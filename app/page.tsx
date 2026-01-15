"use client";

import { useState, useEffect } from "react";
import { 
  Play, 
  Activity, 
  CheckCircle, 
  Film, 
  Server, 
  Cpu, 
  Music, 
  Eye 
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

// --- Types (Matching Backend) ---
type TaskStatus = "pending" | "running" | "completed" | "failed";

interface WorkflowStep {
  name: string;
  status: TaskStatus;
  logs: string[];
}

interface JobState {
  job_id: string;
  progress: number;
  steps: {
    ingest: WorkflowStep;
    vision: WorkflowStep;
    audio: WorkflowStep;
    synthesis: WorkflowStep;
    distribution: WorkflowStep;
  };
  artifacts: { [key: string]: string };
}

export default function ShowrunnerDashboard() {
  const [videoUrl, setVideoUrl] = useState("s3://dailies/stranger_things_s5_raw.mov");
  const [job, setJob] = useState<JobState | null>(null);
  const [isPolling, setIsPolling] = useState(false);

  // --- Actions ---
  const triggerPipeline = async () => {
    try {
      const res = await fetch("http://localhost:8080/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ video_url: videoUrl, theme: "thriller" }),
      });
      const data = await res.json();
      setJob(data);
      setIsPolling(true);
    } catch (e) {
      console.error("API Error", e);
    }
  };

  // --- Polling (Observability Loop) ---
  useEffect(() => {
    if (!isPolling || !job) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`http://localhost:8000/api/jobs/${job.job_id}`);
        const data: JobState = await res.json();
        setJob(data);

        // Stop polling if complete
        if (data.progress === 100) setIsPolling(false);
      } catch (e) {
        console.error("Polling Error", e);
      }
    }, 1000); // 1s interval mimicking live telemetry

    return () => clearInterval(interval);
  }, [isPolling, job?.job_id]);

  return (
    <div className="min-h-screen bg-[#141414] text-gray-100 font-sans selection:bg-red-900">
      {/* 1. Header: Netflix Style */}
      <header className="border-b border-[#333] bg-black/80 backdrop-blur-md sticky top-0 z-50 px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h1 className="text-red-600 font-black text-2xl tracking-tighter">SHOWRUNNER</h1>
          <div className="h-6 w-[1px] bg-[#333]"></div>
          <span className="text-xs font-mono text-gray-500">INTERNAL TOOLS / CONTENT PROMOTION</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
          <span className="text-xs font-mono text-gray-400">SYSTEM ONLINE</span>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-8 grid grid-cols-12 gap-8">
        
        {/* 2. Control Plane (Left) */}
        <div className="col-span-4 space-y-6">
          <div className="bg-[#1f1f1f] border border-[#333] rounded-lg p-6 shadow-2xl">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <Film className="text-red-600" size={20}/> Asset Ingest
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase">S3 Source URL</label>
                <input 
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  className="w-full bg-[#141414] border border-[#333] rounded p-3 mt-1 text-sm font-mono focus:border-red-600 outline-none transition-colors"
                />
              </div>

              <div className="p-4 bg-black/30 rounded border border-[#333] space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Theme</span>
                  <span className="font-mono text-red-400">THRILLER</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Target Duration</span>
                  <span className="font-mono">120s</span>
                </div>
              </div>

              <button 
                onClick={triggerPipeline}
                disabled={isPolling}
                className="w-full bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3 rounded flex items-center justify-center gap-2 transition-all"
              >
                {isPolling ? <Activity className="animate-spin" size={18}/> : <Play fill="currentColor" size={18}/>}
                Start Workflow
              </button>
            </div>
          </div>
          
          {/* Artifacts (Result) */}
          {job?.progress === 100 && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-green-900/20 border border-green-800 p-4 rounded-lg"
            >
              <h3 className="text-green-500 font-bold text-sm mb-2 flex items-center gap-2">
                <CheckCircle size={16}/> Generation Complete
              </h3>
              <a href="#" className="text-xs font-mono text-gray-300 hover:text-white underline truncate block">
                {job.artifacts.trailer_url}
              </a>
            </motion.div>
          )}
        </div>

        {/* 3. Orchestration Plane (Right) */}
        <div className="col-span-8 space-y-6">
          
          {/* A. The Paved Path (DAG Visualization) */}
          <div className="bg-[#1f1f1f] border border-[#333] rounded-lg p-8 relative overflow-hidden min-h-[240px] flex flex-col justify-center">
             {/* Progress Bar Background */}
             <div className="absolute top-0 left-0 h-1 bg-[#333] w-full" />
             <motion.div 
               className="absolute top-0 left-0 h-1 bg-gradient-to-r from-red-600 to-orange-500 z-10"
               initial={{ width: 0 }}
               animate={{ width: `${job?.progress || 0}%` }}
               transition={{ duration: 0.5 }}
             />

             {/* The Nodes */}
             <div className="flex items-center justify-between relative z-10">
               <DagNode step={job?.steps.ingest} icon={<Server size={20}/>} label="Ingest" />
               <div className="h-[2px] flex-1 bg-[#333] mx-2" />
               
               {/* Fan-Out Group */}
               <div className="flex flex-col gap-8">
                 <DagNode step={job?.steps.vision} icon={<Eye size={20}/>} label="Vision (GPU)" />
                 <DagNode step={job?.steps.audio} icon={<Music size={20}/>} label="Audio (Whisper)" />
               </div>

               <div className="h-[2px] flex-1 bg-[#333] mx-2" />
               <DagNode step={job?.steps.synthesis} icon={<Cpu size={20}/>} label="Agentic Edit" />
               <div className="h-[2px] flex-1 bg-[#333] mx-2" />
               <DagNode step={job?.steps.distribution} icon={<Film size={20}/>} label="Render" />
             </div>
          </div>

          {/* B. Telemetry Logs (Live Stream) */}
          <div className="bg-black border border-[#333] rounded-lg h-[400px] flex flex-col font-mono text-xs">
            <div className="px-4 py-2 border-b border-[#333] bg-[#111] flex justify-between">
              <span className="text-gray-500">LIVE TELEMETRY :: JOB {job?.job_id || "WAITING"}</span>
              <span className="text-gray-600">us-west-2</span>
            </div>
            <div className="p-4 overflow-y-auto flex-1 space-y-3">
              <AnimatePresence>
                {/* Aggregate logs from all steps */}
                {Object.values(job?.steps || {})
                  .flatMap(s => s.logs)
                  .sort() // Simple sort by timestamp string
                  .map((log, i) => (
                    <motion.div 
                      key={i}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="flex gap-3"
                    >
                      <span className="text-gray-600">{log.split(']')[0]}]</span>
                      <span className="text-gray-300">{log.split(']')[1]}</span>
                    </motion.div>
                ))}
              </AnimatePresence>
              {!job && <div className="text-gray-700 text-center mt-20 italic">System Idle. Awaiting Trigger...</div>}
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}

// --- Component: DAG Node ---
function DagNode({ step, icon, label }: { step?: WorkflowStep, icon: any, label: string }) {
  const status = step?.status || "pending";
  
  const colors = {
    pending: "bg-[#141414] border-[#333] text-gray-600",
    running: "bg-[#222] border-blue-500 text-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.3)]",
    completed: "bg-[#1a1a1a] border-green-500 text-green-400",
    failed: "bg-red-900/20 border-red-500 text-red-500"
  };

  return (
    <div className={`flex flex-col items-center gap-3 transition-all duration-500`}>
      <div className={`w-12 h-12 rounded-full border-2 flex items-center justify-center ${colors[status]}`}>
        {status === 'running' ? <div className="animate-pulse">{icon}</div> : icon}
      </div>
      <span className={`text-[10px] font-bold uppercase tracking-wider ${status === 'pending' ? 'text-gray-600' : 'text-gray-300'}`}>
        {label}
      </span>
    </div>
  );
}
