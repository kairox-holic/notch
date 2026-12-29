using System.Runtime.InteropServices;
using System.Text.Encodings.Web;
using System.Text.Json;
using NAudio.CoreAudioApi;
using NAudio.Dsp;
using NAudio.Wave;

namespace NotchHelper;

/// <summary>
/// Core helper: live audio levels (WASAPI loopback) and system stats (CPU, RAM, battery).
/// Media session control lives in media-bridge.ps1.
/// </summary>
internal static class Program
{
    private static readonly object OutLock = new();
    private static readonly JsonSerializerOptions JsonOpts = new()
    {
        Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping
    };

    private static void Emit(object payload)
    {
        try
        {
            var json = JsonSerializer.Serialize(payload, JsonOpts);
            lock (OutLock)
            {
                Console.Out.WriteLine(json);
                Console.Out.Flush();
            }
        }
        catch
        {
            // A closed stdout pipe must never crash the helper.
        }
    }

    public static async Task Main()
    {
        _ = Task.Run(AudioCaptureLoop);
        _ = Task.Run(StatsLoopAsync);
        _ = Task.Run(MouseInputLoop);
        _ = Task.Run(FullscreenLoop);
        Emit(new { type = "core-ready" });
        await Task.Delay(Timeout.Infinite);
    }

    // ---------------------------------------------------------------- mouse control (hand gestures)

    [DllImport("user32.dll", SetLastError = true)]
    private static extern bool SetCursorPos(int x, int y);

    [DllImport("user32.dll")]
    private static extern void mouse_event(uint flags, uint dx, uint dy, uint data, UIntPtr extraInfo);

    private const uint MouseLeftDown = 0x0002;
    private const uint MouseLeftUp = 0x0004;

    private static void MouseInputLoop()
    {
        try
        {
            string? line;
            while ((line = Console.In.ReadLine()) != null)
            {
                try
                {
                    var parts = line.Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries);
                    if (parts.Length < 2 || parts[0] != "mouse") continue;
                    if (parts[1] == "move" && parts.Length >= 4 &&
                        int.TryParse(parts[2], out int x) && int.TryParse(parts[3], out int y))
                    {
                        SetCursorPos(x, y);
                    }
                    else if (parts[1] == "down")
                    {
                        mouse_event(MouseLeftDown, 0, 0, 0, UIntPtr.Zero);
                    }
                    else if (parts[1] == "up")
                    {
                        mouse_event(MouseLeftUp, 0, 0, 0, UIntPtr.Zero);
                    }
                }
                catch { /* ignore malformed commands */ }
            }
        }
        catch { /* input closed */ }
    }

    // ---------------------------------------------------------------- audio visualizer

    private const int FftSize = 1024;
    private const int Bands = 8;
    private static readonly double[] BandEdges = { 40, 90, 160, 280, 480, 900, 1800, 3500, 10000 };
    private static readonly float[] BandSmooth = new float[Bands];
    private static long _lastAudioEmitTicks;

    private static void AudioCaptureLoop()
    {
        while (true)
        {
            try
            {
                using var capture = new WasapiLoopbackCapture();
                var format = capture.WaveFormat;
                capture.DataAvailable += (_, e) =>
                {
                    try
                    {
                        ProcessAudio(e.Buffer, e.BytesRecorded, format);
                    }
                    catch { /* ignore malformed audio buffers */ }
                };
                capture.StartRecording();
                Emit(new { type = "audio-ready" });
                while (capture.CaptureState != CaptureState.Stopped)
                {
                    Thread.Sleep(500);
                }
                Thread.Sleep(1200);
            }
            catch (Exception ex)
            {
                Emit(new { type = "audio-error", message = ex.Message });
                Thread.Sleep(3000);
            }
        }
    }

    private static void ProcessAudio(byte[] buffer, int bytesRecorded, WaveFormat format)
    {
        int channels = Math.Max(1, format.Channels);
        int bytesPerSample = format.BitsPerSample / 8;
        if (bytesPerSample <= 0) return;
        int frames = bytesRecorded / (bytesPerSample * channels);
        if (frames < FftSize) return;

        var samples = new Complex[FftSize];
        bool isFloat = format.Encoding == WaveFormatEncoding.IeeeFloat && bytesPerSample == 4;
        bool isPcm16 = format.Encoding == WaveFormatEncoding.Pcm && bytesPerSample == 2;

        for (int i = 0; i < FftSize; i++)
        {
            float sum = 0;
            for (int c = 0; c < channels; c++)
            {
                int offset = (i * channels + c) * bytesPerSample;
                if (isFloat) sum += BitConverter.ToSingle(buffer, offset);
                else if (isPcm16) sum += BitConverter.ToInt16(buffer, offset) / 32768f;
            }
            float sample = sum / channels;
            double window = 0.5 * (1 - Math.Cos(2 * Math.PI * i / (FftSize - 1)));
            samples[i].X = (float)(sample * window);
            samples[i].Y = 0;
        }

        FastFourierTransform.FFT(true, 10, samples);

        double sampleRate = format.SampleRate;
        var levels = new float[Bands];
        for (int b = 0; b < Bands; b++)
        {
            int binStart = Math.Max(1, (int)Math.Floor(BandEdges[b] * FftSize / sampleRate));
            int binEnd = Math.Min(FftSize / 2 - 1, (int)Math.Ceiling(BandEdges[b + 1] * FftSize / sampleRate));
            if (binEnd < binStart) binEnd = binStart;

            double peak = 0;
            for (int k = binStart; k <= binEnd; k++)
            {
                double re = samples[k].X;
                double im = samples[k].Y;
                double mag = Math.Sqrt(re * re + im * im) / (FftSize / 4.0);
                if (mag > peak) peak = mag;
            }

            double level = Math.Log10(1 + peak * 160000.0) / 2.2;
            levels[b] = (float)Math.Clamp(level, 0, 1);
        }

        long now = Environment.TickCount64;
        if (now - _lastAudioEmitTicks < 45) return;
        _lastAudioEmitTicks = now;

        for (int b = 0; b < Bands; b++)
        {
            float target = levels[b];
            float cur = BandSmooth[b];
            cur = target > cur ? cur + (target - cur) * 0.55f : cur + (target - cur) * 0.16f;
            if (cur < 0.002f) cur = 0;
            BandSmooth[b] = cur;
            levels[b] = cur;
        }

        Emit(new { type = "audio", levels });
    }

    // ---------------------------------------------------------------- fullscreen game detection

    [StructLayout(LayoutKind.Sequential)]
    private struct RECT
    {
        public int Left;
        public int Top;
        public int Right;
        public int Bottom;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct MONITORINFO
    {
        public int cbSize;
        public RECT rcMonitor;
        public RECT rcWork;
        public uint dwFlags;
    }

    [DllImport("user32.dll")]
    private static extern IntPtr GetForegroundWindow();

    [DllImport("user32.dll")]
    private static extern bool GetWindowRect(IntPtr hWnd, out RECT rect);

    [DllImport("user32.dll")]
    private static extern bool IsIconic(IntPtr hWnd);

    [DllImport("user32.dll")]
    private static extern bool IsWindowVisible(IntPtr hWnd);

    [DllImport("user32.dll")]
    private static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint pid);

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    private static extern int GetClassName(IntPtr hWnd, System.Text.StringBuilder sb, int max);

    [DllImport("user32.dll")]
    private static extern IntPtr MonitorFromWindow(IntPtr hWnd, uint flags);

    [DllImport("user32.dll", CharSet = CharSet.Auto)]
    private static extern bool GetMonitorInfo(IntPtr hMonitor, ref MONITORINFO info);

    private static void FullscreenLoop()
    {
        bool lastActive = false;
        string lastApp = "";
        while (true)
        {
            Thread.Sleep(800);
            try
            {
                bool active = false;
                string app = "";
                IntPtr hwnd = GetForegroundWindow();
                if (hwnd != IntPtr.Zero && IsWindowVisible(hwnd) && !IsIconic(hwnd))
                {
                    var cls = new System.Text.StringBuilder(128);
                    GetClassName(hwnd, cls, cls.Capacity);
                    string className = cls.ToString();
                    bool shell = className == "Progman" || className == "WorkerW" || className == "Shell_TrayWnd" || className == "Shell_SecondaryTrayWnd";
                    if (!shell && GetWindowRect(hwnd, out RECT rect))
                    {
                        IntPtr mon = MonitorFromWindow(hwnd, 2);
                        var info = new MONITORINFO { cbSize = Marshal.SizeOf<MONITORINFO>() };
                        if (mon != IntPtr.Zero && GetMonitorInfo(mon, ref info))
                        {
                            var m = info.rcMonitor;
                            bool covers = rect.Left <= m.Left + 2 && rect.Top <= m.Top + 2 &&
                                          rect.Right >= m.Right - 2 && rect.Bottom >= m.Bottom - 2;
                            if (covers)
                            {
                                GetWindowThreadProcessId(hwnd, out uint pid);
                                if (pid != 0 && pid != (uint)Environment.ProcessId)
                                {
                                    try
                                    {
                                        var proc = System.Diagnostics.Process.GetProcessById((int)pid);
                                        string name = proc.ProcessName.ToLowerInvariant();
                                        if (name != "explorer" && name != "notchhelper")
                                        {
                                            active = true;
                                            app = proc.ProcessName;
                                        }
                                    }
                                    catch { /* process went away */ }
                                }
                            }
                        }
                    }
                }

                if (active != lastActive || app != lastApp)
                {
                    lastActive = active;
                    lastApp = app;
                    Emit(new { type = "fullscreen", active, app });
                }
            }
            catch { /* ignore detection errors */ }
        }
    }

    // ---------------------------------------------------------------- system stats

    [StructLayout(LayoutKind.Sequential)]
    private struct FILETIME
    {
        public uint Low;
        public uint High;
        public ulong Value => ((ulong)High << 32) | Low;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct MEMORYSTATUSEX
    {
        public uint Length;
        public uint MemoryLoad;
        public ulong TotalPhys;
        public ulong AvailPhys;
        public ulong TotalPageFile;
        public ulong AvailPageFile;
        public ulong TotalVirtual;
        public ulong AvailVirtual;
        public ulong AvailExtendedVirtual;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct SYSTEM_POWER_STATUS
    {
        public byte ACLineStatus;
        public byte BatteryFlag;
        public byte BatteryLifePercent;
        public byte SystemStatusFlag;
        public uint BatteryLifeTime;
        public uint BatteryFullLifeTime;
    }

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool GetSystemTimes(out FILETIME idle, out FILETIME kernel, out FILETIME user);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool GlobalMemoryStatusEx(ref MEMORYSTATUSEX buffer);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool GetSystemPowerStatus(out SYSTEM_POWER_STATUS status);

    private static async Task StatsLoopAsync()
    {
        GetSystemTimes(out var prevIdle, out var prevKernel, out var prevUser);

        while (true)
        {
            await Task.Delay(1000);
            try
            {
                double cpu = 0;
                if (GetSystemTimes(out var idle, out var kernel, out var user))
                {
                    ulong idleDelta = idle.Value - prevIdle.Value;
                    ulong kernelDelta = kernel.Value - prevKernel.Value;
                    ulong userDelta = user.Value - prevUser.Value;
                    ulong total = kernelDelta + userDelta;
                    if (total > 0)
                    {
                        double busy = (double)(total - Math.Min(idleDelta, total)) / total;
                        cpu = Math.Clamp(busy * 100.0, 0, 100);
                    }
                    prevIdle = idle;
                    prevKernel = kernel;
                    prevUser = user;
                }

                double ram = 0;
                var mem = new MEMORYSTATUSEX { Length = (uint)Marshal.SizeOf<MEMORYSTATUSEX>() };
                if (GlobalMemoryStatusEx(ref mem) && mem.TotalPhys > 0)
                {
                    ram = (1.0 - (double)mem.AvailPhys / mem.TotalPhys) * 100.0;
                }

                int battery = -1;
                bool charging = false;
                bool onAc = true;
                if (GetSystemPowerStatus(out var power))
                {
                    battery = power.BatteryLifePercent == 255 ? -1 : power.BatteryLifePercent;
                    charging = (power.BatteryFlag & 8) != 0 || (power.ACLineStatus == 1 && battery >= 0);
                    onAc = power.ACLineStatus == 1;
                }

                Emit(new
                {
                    type = "stats",
                    cpu = Math.Round(cpu, 1),
                    ram = Math.Round(ram, 1),
                    battery,
                    charging,
                    onAc
                });
            }
            catch (Exception ex)
            {
                Emit(new { type = "helper-error", message = ex.Message });
            }
        }
    }
}
