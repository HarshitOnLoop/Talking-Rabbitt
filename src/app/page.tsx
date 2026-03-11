"use client";

import { useState, useRef } from "react";
import Papa from "papaparse";
import { Send, UploadCloud, Loader2, BarChart2 } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

interface Message {
  role: "user" | "ai";
  content: string;
  chartData?: any[];
}

export default function TalkingRabbitt() {
  const [data, setData] = useState<any[] | null>(null);
  const [columns, setColumns] = useState<string[]>([]);
  const [fileName, setFileName] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        setData(results.data as any[]);
        if (results.meta.fields) {
          setColumns(results.meta.fields);
        }
        setMessages([{ role: "ai", content: `I've loaded ${results.data.length} rows from ${file.name}. What would you like to know?` }]);
      },
    });
  };

  const handleSendMessage = async () => {
    if (!input.trim() || !data) return;

    const userMsg = input;
    setMessages((prev) => [...prev, { role: "user", content: userMsg }]);
    setInput("");
    setIsLoading(true);

    try {
      // Send a sample of the data and schema to avoid huge payloads
      const sampleData = data.slice(0, 50); 
      
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          question: userMsg, 
          schema: columns,
          data: sampleData 
        }),
      });

      const result = await response.json();
      
      if (response.ok) {
        setMessages((prev) => [
          ...prev, 
          { 
            role: "ai", 
            content: result.answer,
            chartData: result.chartData 
          }
        ]);
      } else {
        setMessages((prev) => [...prev, { role: "ai", content: "Sorry, I ran into an error processing that." }]);
      }
    } catch (error) {
      setMessages((prev) => [...prev, { role: "ai", content: "Network error occurred." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-white flex flex-col items-center">
      {/* Header */}
      <header className="w-full max-w-5xl py-6 border-b border-neutral-800 flex items-center justify-between px-6">
        <div className="flex items-center gap-2">
          <span className="text-3xl">🐇</span>
          <h1 className="text-xl font-semibold tracking-tight">Talking Rabbitt</h1>
        </div>
        <div className="text-sm text-neutral-400">Conversational Analytics API (React MVP)</div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-5xl grid grid-cols-1 md:grid-cols-3 gap-6 p-6 h-full min-h-[500px]">
        
        {/* Sidebar / Data Source */}
        <div className="col-span-1 border border-neutral-800 rounded-xl bg-neutral-900/50 p-6 flex flex-col gap-6">
          <div>
            <h2 className="text-sm font-medium text-neutral-400 uppercase tracking-wider mb-4">Data Source</h2>
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-neutral-700 hover:border-blue-500 hover:bg-neutral-800/50 transition-all rounded-lg p-8 flex flex-col items-center justify-center cursor-pointer text-center"
            >
              <UploadCloud className="w-8 h-8 text-neutral-400 mb-2" />
              <p className="text-sm font-medium text-neutral-200">
                {fileName ? fileName : "Upload CSV File"}
              </p>
              <p className="text-xs text-neutral-500 mt-1">Enterprise Sales, HR, etc.</p>
              <input 
                type="file" 
                accept=".csv" 
                className="hidden" 
                ref={fileInputRef} 
                onChange={handleFileUpload}
              />
            </div>
          </div>

          {columns.length > 0 && (
            <div>
              <h2 className="text-sm font-medium text-neutral-400 uppercase tracking-wider mb-2">Detected Columns</h2>
              <div className="flex flex-wrap gap-2">
                {columns.map((col) => (
                  <span key={col} className="px-2 py-1 bg-neutral-800 rounded text-xs text-neutral-300">
                    {col}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Chat Interface */}
        <div className="col-span-1 md:col-span-2 border border-neutral-800 rounded-xl bg-neutral-900/50 flex flex-col overflow-hidden">
          
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {!data ? (
              <div className="h-full flex flex-col items-center justify-center text-neutral-500">
                <BarChart2 className="w-12 h-12 mb-4 opacity-50" />
                <p>Upload a CSV file to start querying your data.</p>
              </div>
            ) : messages.length === 0 ? (
              <div className="h-full flex items-center justify-center text-neutral-500">
                Data loaded. Ask me anything.
              </div>
            ) : (
              messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[85%] rounded-2xl px-5 py-4 ${msg.role === "user" ? "bg-blue-600 text-white" : "bg-neutral-800 text-neutral-200"}`}>
                    <p className="leading-relaxed">{msg.content}</p>
                    
                    {/* Render Chart if AI provided data */}
                    {msg.chartData && msg.chartData.length > 0 && (
                      <div className="mt-6 h-64 w-full bg-neutral-900 rounded-lg p-4 border border-neutral-700">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={msg.chartData}>
                            <XAxis dataKey="label" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                            <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}`} />
                            <Tooltip 
                              contentStyle={{ backgroundColor: "#171717", border: "1px solid #333", borderRadius: "8px" }}
                              itemStyle={{ color: "#fff" }}
                            />
                            <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-neutral-800 rounded-2xl px-5 py-4 flex items-center gap-3">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                  <span className="text-neutral-400 text-sm">Analyzing dataset...</span>
                </div>
              </div>
            )}
          </div>

          {/* Input Area */}
          <div className="p-4 bg-neutral-900 border-t border-neutral-800">
            <div className="relative flex items-center">
              <input
                type="text"
                disabled={!data || isLoading}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                placeholder={data ? "Ask about your data..." : "Upload data first"}
                className="w-full bg-neutral-950 border border-neutral-700 rounded-full py-4 pl-6 pr-14 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-white"
              />
              <button 
                disabled={!data || isLoading || !input.trim()}
                onClick={handleSendMessage}
                className="absolute right-2 p-3 bg-blue-600 hover:bg-blue-500 disabled:bg-neutral-800 text-white rounded-full transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
