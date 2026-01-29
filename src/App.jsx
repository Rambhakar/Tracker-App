import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Trash2, CheckCircle, Circle, Save, AlertTriangle, X } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import gsap from "gsap";

const today = new Date().toISOString().split("T")[0];

const getWeek = (date) => {
  const d = new Date(date);
  const onejan = new Date(d.getFullYear(), 0, 1);
  return Math.ceil(((d - onejan) / 86400000 + onejan.getDay() + 1) / 7);
};

export default function TrackerApp() {
  const cardRef = useRef(null);
  const [tasks, setTasks] = useState(() => JSON.parse(localStorage.getItem("tasks")) || {});
  const [text, setText] = useState("");
  const [date, setDate] = useState(today);
  const [saved, setSaved] = useState(true);
  const [view, setView] = useState("daily");
  const [confirmId, setConfirmId] = useState(null);

  // GSAP entry animation
  useEffect(() => {
    gsap.fromTo(cardRef.current, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: "power3.out" });
  }, []);

  // ⚠️ unsaved changes browser warning
  useEffect(() => {
    const handler = (e) => {
      if (!saved) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [saved]);

  const saveToLocal = () => {
    localStorage.setItem("tasks", JSON.stringify(tasks));
    setSaved(true);
  };

  const addTask = () => {
    if (!text.trim()) return;
    setTasks({ ...tasks, [date]: [...(tasks[date] || []), { id: Date.now(), text, done: false }] });
    setText("");
    setSaved(false);
  };

  const toggleTask = (id) => {
    setTasks({ ...tasks, [date]: tasks[date].map(t => t.id === id ? { ...t, done: !t.done } : t) });
    setSaved(false);
  };

  const confirmDelete = () => {
    setTasks({ ...tasks, [date]: tasks[date].filter(t => t.id !== confirmId) });
    setConfirmId(null);
    setSaved(false);
  };

  // 📊 chart data
  let chartData = [];
  if (view === "daily") chartData = Object.keys(tasks).map(d => ({ label: d, completed: tasks[d].filter(t => t.done).length }));
  if (view === "weekly") {
    const map = {};
    Object.keys(tasks).forEach(d => { const k = `Week ${getWeek(d)}`; map[k] = (map[k] || 0) + tasks[d].filter(t => t.done).length; });
    chartData = Object.keys(map).map(k => ({ label: k, completed: map[k] }));
  }
  if (view === "monthly") {
    const map = {};
    Object.keys(tasks).forEach(d => { const k = d.slice(0, 7); map[k] = (map[k] || 0) + tasks[d].filter(t => t.done).length; });
    chartData = Object.keys(map).map(k => ({ label: k, completed: map[k] }));
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-black flex items-center justify-center p-4">
      <motion.div ref={cardRef} className="w-full max-w-md bg-white/10 backdrop-blur-2xl rounded-3xl shadow-2xl p-6">

        {/* Header */}
        <div className="flex justify-between items-center mb-2">
          <h1 className="text-xl font-bold text-white">📊 Habit Tracker</h1>
          <button onClick={saveToLocal} className={`px-3 py-1 rounded-xl text-sm ${saved ? "bg-gray-500" : "bg-emerald-500 hover:bg-emerald-600"} text-white`}>
            <Save size={16} className="inline" /> {saved ? "Saved" : "Save"}
          </button>
        </div>

        {!saved && <div className="flex items-center gap-2 text-yellow-400 text-sm mb-3"><AlertTriangle size={16} /> Unsaved changes</div>}

        {/* Date */}
        <input type="date" value={date} onChange={e => setDate(e.target.value)} className="w-full mb-3 px-3 py-2 rounded-xl bg-white/20 text-white" />

        {/* Input */}
        <div className="flex gap-2 mb-4">
          <input value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === "Enter" && addTask()} placeholder="New habit..." className="flex-1 px-3 py-2 rounded-xl bg-white/20 text-white outline-none" />
          <button onClick={addTask} className="px-3 rounded-xl bg-emerald-500 text-white"><Plus /></button>
        </div>

        {/* List */}
        <AnimatePresence>
          {(tasks[date] || []).map(task => (
            <motion.div key={task.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -40 }} className="flex justify-between items-center bg-white/15 rounded-xl px-3 py-2 mb-2">
              <div onClick={() => toggleTask(task.id)} className="flex items-center gap-2 cursor-pointer">
                {task.done ? <CheckCircle className="text-emerald-400" /> : <Circle className="text-white/60" />}
                <span className={`text-white ${task.done ? "line-through opacity-60" : ""}`}>{task.text}</span>
              </div>
              <Trash2 onClick={() => setConfirmId(task.id)} className="text-red-400 cursor-pointer" size={18} />
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Chart controls */}
        <div className="flex gap-2 mt-4">
          {["daily", "weekly", "monthly"].map(v => (
            <button key={v} onClick={() => setView(v)} className={`flex-1 py-1 rounded-xl text-sm ${view === v ? "bg-emerald-500" : "bg-white/20"} text-white`}>{v}</button>
          ))}
        </div>

        {/* Chart */}
        <div className="h-48 mt-4">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}><XAxis dataKey="label" hide /><YAxis /><Tooltip /><Line type="monotone" dataKey="completed" strokeWidth={3} /></LineChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      {/* Custom Delete Modal */}
      <AnimatePresence>
        {confirmId && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/60 flex items-center justify-center">
            <motion.div initial={{ scale: 0.8 }} animate={{ scale: 1 }} exit={{ scale: 0.8 }} className="bg-slate-800 rounded-2xl p-6 w-80 text-center">
              <h3 className="text-white font-semibold mb-2">Delete Habit?</h3>
              <p className="text-white/60 text-sm mb-4">This action cannot be undone.</p>
              <div className="flex gap-3">
                <button onClick={() => setConfirmId(null)} className="flex-1 py-2 rounded-xl bg-gray-600 text-white">Cancel</button>
                <button onClick={confirmDelete} className="flex-1 py-2 rounded-xl bg-red-500 text-white">Delete</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
