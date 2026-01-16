import { useEffect, useState, useRef } from 'react'
import axios from 'axios'
import { 
  Activity, 
  Wind, 
  Battery, 
  BatteryWarning, 
  AlertTriangle, 
  CheckCircle2, 
  Plane,
  Wifi,
  WifiOff,
  Terminal,
  Clock
} from 'lucide-react'

function App() {
  const [data, setData] = useState({
    telemetry: { altitude_m: 0, airspeed_ms: 0, battery_voltage_v: 0 },
    alert: null
  })
  
  const [isOnline, setIsOnline] = useState(false)
  const [logs, setLogs] = useState([])
  const logsEndRef = useRef(null)

  // --- LOGGING SYSTEM ---
  const addLog = (message, type = 'INFO') => {
    const timestamp = new Date().toLocaleTimeString('en-US', { hour12: false })
    setLogs(prev => {
      const newLog = { id: Date.now(), timestamp, message, type }
      // Keep only last 50 logs to prevent memory leaks
      return [...prev.slice(-49), newLog]
    })
  }

  // Scroll to bottom when logs change
  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [logs])

  // Monitor Connection Status for Logs
  useEffect(() => {
    if (isOnline) {
      addLog('Connection to Telemetry Bridge established.', 'SUCCESS')
    } else {
      // Don't log on initial load (when false by default), only if it drops
      if (logs.length > 0) addLog('Connection to Telemetry Bridge lost.', 'ERROR')
    }
  }, [isOnline])

  // Monitor Alerts for Logs
  useEffect(() => {
    if (data.alert) {
      addLog(`FAILSAFE TRIGGERED: ${data.alert.details}`, 'CRITICAL')
    }
  }, [data.alert])

  // Initial System Boot Log
  useEffect(() => {
    addLog('System initialized. Waiting for telemetry stream...', 'INFO')
  }, [])

  // --- POLLING LOGIC ---
  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await axios.get('http://localhost:8008/data')
        setData(response.data)
        if (!isOnline) setIsOnline(true)
      } catch (error) {
        if (isOnline) setIsOnline(false)
      }
    }

    const interval = setInterval(fetchData, 500)
    return () => clearInterval(interval)
  }, [isOnline]) // Dependency ensures we have access to latest isOnline state

  const { telemetry, alert } = data

  // Helper: Battery Icon & Color Logic
  const getBatteryStatus = (v) => {
    if (v < 21.0) return { color: 'text-red-500', bg: 'bg-red-500', icon: <BatteryWarning className="w-6 h-6 animate-pulse" />, status: 'CRITICAL' }
    if (v < 22.5) return { color: 'text-orange-400', bg: 'bg-orange-400', icon: <BatteryWarning className="w-6 h-6" />, status: 'LOW' }
    return { color: 'text-emerald-400', bg: 'bg-emerald-400', icon: <Battery className="w-6 h-6" />, status: 'GOOD' }
  }

  const batt = getBatteryStatus(telemetry.battery_voltage_v)

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans pb-10 flex flex-col">
      
      {/* --- TOP NAVIGATION --- */}
      <nav className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-cyan-500/10 rounded-lg">
              <Plane className="w-6 h-6 text-cyan-400" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-white">
              Falcry<span className="text-cyan-400">X</span>
            </h1>
          </div>
          <div className={`flex items-center gap-3 px-4 py-1.5 rounded-full border transition-colors duration-300 ${
            isOnline 
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
              : 'bg-red-500/10 border-red-500/20 text-red-400'
          }`}>
            {isOnline ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
            <span className="text-xs font-bold tracking-wide uppercase">
              {isOnline ? 'System Online' : 'Connection Lost'}
            </span>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 pt-8 flex-grow w-full">
        
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-6">
            
            {/* --- SECTION 1: MISSION STATUS --- */}
            <div className="lg:col-span-1">
                <div className="h-full rounded-2xl border border-slate-800 bg-slate-900/40 p-6 flex flex-col">
                    <h2 className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-4">Mission Status</h2>
                    {alert ? (
                        <div className="flex-1 flex flex-col justify-center items-center text-center animate-in fade-in">
                            <div className="p-4 bg-red-500/10 rounded-full mb-4 animate-pulse">
                                <AlertTriangle className="w-12 h-12 text-red-500" />
                            </div>
                            <h3 className="text-xl font-bold text-red-500 mb-2">CRITICAL FAILURE</h3>
                            <p className="text-sm text-red-200/70 mb-6">{alert.details}</p>
                            <div className="w-full bg-red-950/30 rounded p-3 border border-red-500/20">
                                <span className="text-xs font-mono text-red-400">Code: FAILSAFE_TRIG</span>
                            </div>
                        </div>
                    ) : (
                        <div className="flex-1 flex flex-col justify-center items-center text-center">
                            <div className="p-4 bg-emerald-500/10 rounded-full mb-4">
                                <CheckCircle2 className="w-12 h-12 text-emerald-500" />
                            </div>
                            <h3 className="text-xl font-bold text-emerald-400 mb-2">ALL SYSTEMS NOMINAL</h3>
                            <p className="text-sm text-slate-500 mb-6">No active faults detected.</p>
                            <div className="w-full bg-emerald-950/30 rounded p-3 border border-emerald-500/20">
                                <span className="text-xs font-mono text-emerald-400">Code: OK_00</span>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* --- SECTION 2: TELEMETRY GRID --- */}
            <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* Altitude */}
                <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6 flex flex-col justify-between">
                    <div className="flex justify-between items-start">
                        <span className="text-slate-400 text-xs font-bold uppercase tracking-widest">Altitude</span>
                        <Activity className="w-5 h-5 text-cyan-400" />
                    </div>
                    <div className="mt-4">
                        <div className="flex items-baseline gap-1">
                            <span className="text-5xl font-bold text-white font-mono tracking-tighter">
                                {telemetry.altitude_m.toFixed(1)}
                            </span>
                            <span className="text-lg text-slate-500 font-medium">m</span>
                        </div>
                        <div className="w-full bg-slate-800 h-1.5 mt-4 rounded-full overflow-hidden">
                            <div className="bg-cyan-500 h-full transition-all duration-500" style={{ width: `${(telemetry.altitude_m / 150) * 100}%` }}></div>
                        </div>
                    </div>
                </div>

                {/* Airspeed */}
                <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6 flex flex-col justify-between">
                    <div className="flex justify-between items-start">
                        <span className="text-slate-400 text-xs font-bold uppercase tracking-widest">Airspeed</span>
                        <Wind className="w-5 h-5 text-indigo-400" />
                    </div>
                    <div className="mt-4">
                        <div className="flex items-baseline gap-1">
                            <span className="text-5xl font-bold text-white font-mono tracking-tighter">
                                {telemetry.airspeed_ms.toFixed(1)}
                            </span>
                            <span className="text-lg text-slate-500 font-medium">m/s</span>
                        </div>
                        <div className="w-full bg-slate-800 h-1.5 mt-4 rounded-full overflow-hidden">
                            <div className="bg-indigo-500 h-full transition-all duration-500" style={{ width: `${(telemetry.airspeed_ms / 30) * 100}%` }}></div>
                        </div>
                    </div>
                </div>

                {/* Battery */}
                <div className={`rounded-2xl border p-6 flex flex-col justify-between transition-colors duration-300 ${batt.status === 'CRITICAL' ? 'bg-red-950/20 border-red-500/50' : 'bg-slate-900/40 border-slate-800'}`}>
                    <div className="flex justify-between items-start">
                        <span className="text-slate-400 text-xs font-bold uppercase tracking-widest">Battery</span>
                        {batt.icon}
                    </div>
                    <div className="mt-4">
                        <div className="flex items-baseline gap-1">
                            <span className={`text-5xl font-bold font-mono tracking-tighter ${batt.color}`}>
                                {telemetry.battery_voltage_v.toFixed(1)}
                            </span>
                            <span className={`text-lg font-medium ${batt.color} opacity-70`}>V</span>
                        </div>
                        <div className="flex items-center gap-2 mt-4">
                            <div className="flex-1 bg-slate-800 h-1.5 rounded-full overflow-hidden">
                                <div 
                                    className={`h-full transition-all duration-500 ${batt.bg}`}
                                    style={{ width: `${Math.max(0, (telemetry.battery_voltage_v - 19) / (25.2 - 19) * 100)}%` }} 
                                ></div>
                            </div>
                        </div>
                    </div>
                </div>

            </div>
        </div>

        {/* --- SECTION 3: SYSTEM LOGS PANEL --- */}
        <div className="rounded-xl border border-slate-800 bg-black/60 backdrop-blur-sm overflow-hidden flex flex-col h-64">
            <div className="bg-slate-900/80 px-4 py-2 border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-400">
                    <Terminal className="w-4 h-4" />
                    <span className="text-xs font-bold uppercase tracking-wider">System Log Console</span>
                </div>
                <div className="flex gap-2">
                     <span className="w-2 h-2 rounded-full bg-red-500"></span>
                     <span className="w-2 h-2 rounded-full bg-yellow-500"></span>
                     <span className="w-2 h-2 rounded-full bg-green-500"></span>
                </div>
            </div>
            
            <div className="p-4 overflow-y-auto font-mono text-xs space-y-2 flex-grow scrollbar-hide">
                {logs.length === 0 && <span className="text-slate-600 italic">No system events recorded...</span>}
                
                {logs.map((log) => (
                    <div key={log.id} className="flex items-start gap-3 border-l-2 border-slate-800 pl-3 hover:bg-slate-900/30 p-1 rounded">
                        <span className="text-slate-500 shrink-0">{log.timestamp}</span>
                        
                        {log.type === 'INFO' && <span className="text-blue-400 font-bold w-12 shrink-0">INFO</span>}
                        {log.type === 'SUCCESS' && <span className="text-emerald-400 font-bold w-12 shrink-0">OK</span>}
                        {log.type === 'ERROR' && <span className="text-red-400 font-bold w-12 shrink-0">ERR</span>}
                        {log.type === 'CRITICAL' && <span className="text-red-500 font-bold w-12 shrink-0 animate-pulse">CRIT</span>}
                        
                        <span className={`text-slate-300 ${log.type === 'CRITICAL' ? 'text-red-200' : ''}`}>
                            {log.message}
                        </span>
                    </div>
                ))}
                <div ref={logsEndRef} />
            </div>
        </div>

      </main>
    </div>
  )
}

export default App