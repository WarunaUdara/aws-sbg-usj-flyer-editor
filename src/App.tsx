import { useEffect, useRef, useState } from "react";
import { AgentPanel } from "./agent/AgentPanel";
import markup from "./editor/studio-markup.html?raw";
import { mountStudio, type StudioApi } from "./editor/studio-engine.js";
import "./editor/studio.css";
import "./agent/agent.css";

export default function App() {
  const [api, setApi] = useState<StudioApi | null>(null);
  const [agentOpen, setAgentOpen] = useState(false);
  const mounted = useRef(false);

  useEffect(() => {
    if (mounted.current) return;
    mounted.current = true;
    setApi(mountStudio());
  }, []);

  useEffect(() => {
    const trigger = document.getElementById("agentOpen");
    if (!trigger) return;
    const onOpen = () => setAgentOpen(true);
    trigger.addEventListener("click", onOpen);
    return () => trigger.removeEventListener("click", onOpen);
  }, []);

  return (
    <>
      <div className="studio-mount" dangerouslySetInnerHTML={{ __html: markup }} />
      <AgentPanel api={api} open={agentOpen} onClose={() => setAgentOpen(false)} />
    </>
  );
}
