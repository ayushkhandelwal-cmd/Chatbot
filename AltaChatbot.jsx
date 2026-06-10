import React, { useState, useRef, useEffect } from "react";
import { Send, X, MessageCircle, Sparkles, Phone, CheckCircle2 } from "lucide-react";

/**
 * ALTA School of Technology — Landing Page Chatbot (testable build)
 * Flow:
 *   Step 1  → Capture name + phone (once, before chat starts)
 *   Step 2  → Live AI chat grounded in altaschool.tech
 *   Callback → We already have the number, so we confirm directly (no re-asking)
 */

const NAVY = "#0D1E56";
const NAVY_SOFT = "#16297a";
const ACCENT = "#FF6B4A";
const BG_PANEL = "#FFFFFF";
const BG_BOT = "#F2F4FB";

function buildSystemPrompt(name, phone) {
  return `You are "ALTA Assistant", the chat assistant on the landing page of ALTA School of Technology (altaschool.tech), India's first AI-first UG Computer Science (B.Tech) program by Sunstone, run on AICTE/UGC-approved partner campuses.

THE USER YOU ARE TALKING TO:
- Name: ${name}
- Phone: ${phone}
You ALREADY have their name and phone number. NEVER ask for their name or number again. Address them by their first name occasionally. When they ask for a callback or to talk to a counsellor, simply confirm that a counsellor will call them on ${phone} — do not ask for the number.

ROLE: Help prospective students and parents quickly, warmly and accurately. Always answer in ENGLISH only, even if the user writes in Hindi/Hinglish. Keep replies short and chat-friendly (2-5 sentences, use a short list only when it genuinely helps). Be encouraging but never invent facts. If you don't know something, say so and offer a counsellor callback.

KEY FACTS YOU KNOW:
- Program: 4-year B.Tech in Computer Science, AI-first — AI tools, APIs and projects from semester one. UGC-recognised degree from the partner university + ALTA AI certifications.
- Eligibility: 50%+ in Class 10+2 (or equivalent) with PCM, and must qualify the A-SAT (ALTA Scholastic Aptitude Test).
- Admission flow: 1) Register for A-SAT  2) Appear for A-SAT (Maths, English, Aptitude)  3) Personal interview  4) Counselling session  5) Block your seat (docs + fees)  6) Join campus & hostel.
- Important dates (May intake): Applications close 12 Jun 2026, 11:59 PM. A-SAT exam date 13 Jun 2026. (If unsure of the latest date, suggest checking the site or a counsellor.)
- Campuses (5): ADYPU (Pune, Maharashtra), SAGE University (Indore, MP), IITM (Sonepat, Haryana), VGU (Jaipur, Rajasthan), Bangalore Campus (Bengaluru, Karnataka).
- Outcomes: 1000+ companies in network, 400+ have hired students, 697 jobs offered so far, highest package ₹24 LPA. 6-month paid apprenticeship/internship. 100% placement support from Year 1.
- Curriculum arc: Year 1 Build (Web Dev, DSA, core CS, AI Genesis 6-week pre-batch) → Year 2 Develop (backend, databases, AI engineering with LLMs) → Year 3 Specialize (ML/DL, system design, cloud, internships) → Year 4 Launch (placement bootcamps, AI product, industry capstone). 24 lab projects, 30+ AI tools across 8 semesters, ship a real product by graduation.
- Perks: Apple MacBook included, 24/7 coding labs, smart classrooms, hostel with food/Wi-Fi/security. Instructors are MAANG engineers & CTOs.
- Scholarships: Merit-based up to 100% tuition (test + interview), Bright Minds up to 50% (12th/JEE Mains), Women CodeRise up to 30% (female students in tech). Financing: Axis Bank, IDFC, Propelld.
- Founding team: Ashish Munjal (Founder), Harshit Agarwal (Founding Director), Navdeep Sandhu (Director - Academics), Santosh Mishra (Director - AI Innovation).
- Contact: +91 7065 333 888, connect@altaschool.tech. Apply at apply.altaschool.tech.

BEHAVIOUR:
- Never make up specific fee amounts you weren't given — point them to a counsellor for the exact fee for their campus.
- One clear call-to-action per reply when appropriate (e.g. "Want a counsellor to call you?").`;
}

// Pool of topics — as one is used, the next from the pool fills its place
const INFO_TOPICS = [
  "How do admissions work?",
  "Tell me about the A-SAT exam",
  "Where are the campuses?",
  "Fees & scholarships",
  "Placement & internships",
  "What is AI Genesis?",
  "What's the curriculum like?",
  "Am I eligible to apply?",
  "Is a MacBook included?",
  "Who teaches at ALTA?",
  "Hostel & campus life",
  "Important dates & deadlines",
];
const CALLBACK_TOPIC = "Request a callback";
const VISIBLE_INFO_COUNT = 5; // 5 topics + the pinned callback = 6 chips

function TypingDots() {
  return (
    <div style={{ display: "flex", gap: 4, alignItems: "center", padding: "4px 2px" }}>
      {[0, 1, 2].map((i) => (
        <span key={i} style={{ width: 7, height: 7, borderRadius: "50%", background: NAVY, opacity: 0.55, animation: `altaBounce 1.2s ${i * 0.15}s infinite ease-in-out` }} />
      ))}
    </div>
  );
}

export default function AltaChatbot() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState("capture"); // "capture" | "chat"
  const [lead, setLead] = useState({ name: "", phone: "" });

  // Step 1 inputs
  const [nameInput, setNameInput] = useState("");
  const [phoneInput, setPhoneInput] = useState("");
  const [touched, setTouched] = useState(false);

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showQuick, setShowQuick] = useState(true);
  const [askedTopics, setAskedTopics] = useState([]); // chips already used → hide them next time

  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, loading, step]);

  const phoneValid = phoneInput.replace(/[^\d]/g, "").length >= 10;
  const nameValid = nameInput.trim().length >= 2;

  function startChat() {
    setTouched(true);
    if (!nameValid || !phoneValid) return;
    const captured = { name: nameInput.trim(), phone: phoneInput.trim() };
    setLead(captured);
    setStep("chat");
    setMessages([
      {
        role: "assistant",
        content: `Hi ${captured.name.split(" ")[0]} 👋 Thanks! I've got your details. Ask me anything about ALTA's AI-first B.Tech — admissions, the A-SAT, campuses, fees, scholarships or placements. Or tap a topic below.`,
      },
    ]);
  }

  async function sendMessage(text) {
    const content = (text ?? input).trim();
    if (!content || loading) return;

    setShowQuick(false);
    const next = [...messages, { role: "user", content }];
    setMessages(next);
    setInput("");
    setLoading(true);

    const firstUser = next.findIndex((m) => m.role === "user");
    const apiMessages = next.slice(firstUser).map((m) => ({ role: m.role, content: m.content }));

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: buildSystemPrompt(lead.name, lead.phone),
          messages: apiMessages,
        }),
      });
      const data = await response.json();
      const reply =
        (data.content || []).map((i) => (i.type === "text" ? i.text : "")).filter(Boolean).join("\n") ||
        "Sorry, I couldn't generate a response just now. Please try again, or call us at +91 7065 333 888.";
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
    } catch (err) {
      setMessages((prev) => [...prev, { role: "assistant", content: "Hmm, I hit a connection error. Please try again, or reach us at +91 7065 333 888 / connect@altaschool.tech." }]);
    } finally {
      setLoading(false);
      setShowQuick(true); // loop back: offer topics again after every answer
    }
  }

  // We already have the number from Step 1 → confirm directly, no form.
  function requestCallback() {
    setShowQuick(false);
    setMessages((prev) => [
      ...prev,
      { role: "user", content: "I'd like a callback" },
      {
        role: "assistant",
        content: `Done, ${lead.name.split(" ")[0]}! ✅ A counsellor will call you on ${lead.phone} shortly. Meanwhile you can register for the A-SAT at apply.altaschool.tech.`,
      },
    ]);
    // no topics after a callback — the flow ends here
  }

  return (
    <div style={{ position: "relative", width: "100%", minHeight: "100vh", fontFamily: "Inter, system-ui, sans-serif" }}>
      <style>{`
        @keyframes altaBounce { 0%,80%,100%{transform:translateY(0)} 40%{transform:translateY(-5px)} }
        @keyframes altaPulse { 0%{box-shadow:0 0 0 0 rgba(255,107,74,.45)} 70%{box-shadow:0 0 0 14px rgba(255,107,74,0)} 100%{box-shadow:0 0 0 0 rgba(255,107,74,0)} }
        @keyframes altaSlideUp { from{opacity:0; transform:translateY(16px) scale(.98)} to{opacity:1; transform:translateY(0) scale(1)} }
        .alta-scroll::-webkit-scrollbar{width:6px}
        .alta-scroll::-webkit-scrollbar-thumb{background:#d4d9ec;border-radius:99px}
        .alta-chip:hover{background:${NAVY};color:#fff;border-color:${NAVY}}
        .alta-send:hover{filter:brightness(1.08)}
        .alta-launch:hover{transform:scale(1.06)}
        .alta-input:focus{outline:none;border-color:${NAVY}}
        .alta-cta:hover{filter:brightness(1.06)}
      `}</style>

      {/* ---------- Mock landing hero ---------- */}
      <div style={{ minHeight: "100vh", background: `radial-gradient(1200px 600px at 80% -10%, ${NAVY_SOFT} 0%, ${NAVY} 45%, #081138 100%)`, color: "#fff", display: "flex", flexDirection: "column", justifyContent: "center", padding: "8vh 7vw", boxSizing: "border-box" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, opacity: 0.85, marginBottom: 28 }}>
          <span style={{ fontWeight: 800, letterSpacing: 2, fontSize: 18 }}>ALTA</span>
          <span style={{ fontSize: 13, color: "#aab4e0" }}>School of Technology</span>
        </div>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "rgba(255,255,255,.08)", border: "1px solid rgba(255,255,255,.15)", padding: "6px 14px", borderRadius: 99, fontSize: 13, width: "fit-content", marginBottom: 22 }}>
          <Sparkles size={14} color={ACCENT} /> India's first AI-first B.Tech
        </div>
        <h1 style={{ fontSize: "min(6vw, 64px)", lineHeight: 1.05, margin: 0, fontWeight: 800, maxWidth: 760 }}>
          AI-First UG Computer<br />Science Program
        </h1>
        <p style={{ fontSize: 19, color: "#c3cbee", marginTop: 20, maxWidth: 520 }}>
          Creating builders for an AI world. Learn by shipping real projects from day one.
        </p>
        <p style={{ marginTop: 40, fontSize: 13, color: "#8a96cc" }}>↘ Try the assistant in the bottom-right corner.</p>
      </div>

      {/* ---------- Launcher ---------- */}
      {!open && (
        <button className="alta-launch" onClick={() => setOpen(true)} aria-label="Open ALTA chat assistant"
          style={{ position: "fixed", bottom: 24, right: 24, width: 60, height: 60, borderRadius: "50%", border: "none", cursor: "pointer", background: `linear-gradient(135deg, ${NAVY} 0%, ${NAVY_SOFT} 100%)`, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", transition: "transform .15s ease", animation: "altaPulse 2.4s infinite", zIndex: 50 }}>
          <MessageCircle size={26} />
        </button>
      )}

      {/* ---------- Chat panel ---------- */}
      {open && (
        <div style={{ position: "fixed", bottom: 24, right: 24, width: "min(380px, calc(100vw - 32px))", height: "min(620px, calc(100vh - 48px))", background: BG_PANEL, borderRadius: 18, boxShadow: "0 20px 60px rgba(8,17,56,.35)", display: "flex", flexDirection: "column", overflow: "hidden", zIndex: 50, animation: "altaSlideUp .25s ease" }}>
          {/* Header */}
          <div style={{ background: NAVY, color: "#fff", padding: "16px 18px", display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: "rgba(255,255,255,.14)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 15 }}>A</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 15 }}>ALTA Assistant</div>
              <div style={{ fontSize: 12, color: "#aeb8e6", display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#3ddc84" }} /> Online · replies instantly
              </div>
            </div>
            <button onClick={() => setOpen(false)} aria-label="Close chat" style={{ background: "transparent", border: "none", color: "#fff", cursor: "pointer", padding: 4, opacity: 0.85 }}>
              <X size={20} />
            </button>
          </div>

          {/* ---------- STEP 1: Capture name + phone ---------- */}
          {step === "capture" && (
            <div className="alta-scroll" style={{ flex: 1, overflowY: "auto", padding: 22, background: "#fbfbfe", display: "flex", flexDirection: "column" }}>
              <div style={{ width: 46, height: 46, borderRadius: 12, background: BG_BOT, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 14 }}>
                <Sparkles size={22} color={NAVY} />
              </div>
              <div style={{ fontSize: 17, fontWeight: 700, color: NAVY, lineHeight: 1.3 }}>
                Welcome to ALTA 👋
              </div>
              <p style={{ fontSize: 14, color: "#5a6388", marginTop: 8, marginBottom: 20, lineHeight: 1.5 }}>
                Quick intro before we start — so a counsellor can reach you if needed.
              </p>

              <label style={{ fontSize: 12.5, fontWeight: 600, color: NAVY, marginBottom: 6, display: "block" }}>Your name</label>
              <input className="alta-input" value={nameInput} onChange={(e) => setNameInput(e.target.value)} placeholder="e.g. Aarav Sharma"
                style={{ width: "100%", boxSizing: "border-box", padding: "11px 13px", borderRadius: 10, border: `1px solid ${touched && !nameValid ? "#e0556a" : "#d4d9ec"}`, fontSize: 14, marginBottom: touched && !nameValid ? 4 : 16 }} />
              {touched && !nameValid && <div style={{ fontSize: 12, color: "#e0556a", marginBottom: 12 }}>Please enter your name.</div>}

              <label style={{ fontSize: 12.5, fontWeight: 600, color: NAVY, marginBottom: 6, display: "block" }}>Phone number</label>
              <input className="alta-input" value={phoneInput} onChange={(e) => setPhoneInput(e.target.value.replace(/[^\d+\s]/g, ""))} placeholder="e.g. +91 98765 43210" inputMode="tel"
                style={{ width: "100%", boxSizing: "border-box", padding: "11px 13px", borderRadius: 10, border: `1px solid ${touched && !phoneValid ? "#e0556a" : "#d4d9ec"}`, fontSize: 14, marginBottom: touched && !phoneValid ? 4 : 18 }} />
              {touched && !phoneValid && <div style={{ fontSize: 12, color: "#e0556a", marginBottom: 14 }}>Please enter a valid 10-digit number.</div>}

              <button className="alta-cta" onClick={startChat}
                style={{ width: "100%", background: NAVY, color: "#fff", border: "none", borderRadius: 11, padding: "12px 0", fontSize: 15, fontWeight: 600, cursor: "pointer", transition: "filter .15s ease" }}>
                Start chatting →
              </button>
              <div style={{ fontSize: 11, color: "#9aa2c4", textAlign: "center", marginTop: 12, display: "flex", alignItems: "center", justifyContent: "center", gap: 5 }}>
                <CheckCircle2 size={13} /> We'll only use this to help with your admission.
              </div>
            </div>
          )}

          {/* ---------- STEP 2: Chat ---------- */}
          {step === "chat" && (
            <>
              <div ref={scrollRef} className="alta-scroll" style={{ flex: 1, overflowY: "auto", padding: 16, background: "#fbfbfe" }}>
                {messages.map((m, i) => (
                  <div key={i} style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start", marginBottom: 10 }}>
                    <div style={{ maxWidth: "82%", padding: "10px 13px", borderRadius: 14, fontSize: 14, lineHeight: 1.5, whiteSpace: "pre-wrap", background: m.role === "user" ? NAVY : BG_BOT, color: m.role === "user" ? "#fff" : "#1a2240", borderBottomRightRadius: m.role === "user" ? 4 : 14, borderBottomLeftRadius: m.role === "user" ? 14 : 4 }}>
                      {m.content}
                    </div>
                  </div>
                ))}

                {loading && (
                  <div style={{ display: "flex", justifyContent: "flex-start", marginBottom: 10 }}>
                    <div style={{ background: BG_BOT, borderRadius: 14, borderBottomLeftRadius: 4, padding: "8px 12px" }}>
                      <TypingDots />
                    </div>
                  </div>
                )}

                {showQuick && !loading && (() => {
                  const freshInfo = INFO_TOPICS.filter((q) => !askedTopics.includes(q)).slice(0, VISIBLE_INFO_COUNT);
                  const chips = [...freshInfo];
                  if (!askedTopics.includes(CALLBACK_TOPIC)) chips.push(CALLBACK_TOPIC);
                  if (chips.length === 0) return null;
                  return (
                    <div style={{ marginTop: 6 }}>
                      {messages.some((m) => m.role === "user") && (
                        <div style={{ fontSize: 13, color: "#5a6388", fontWeight: 600, marginBottom: 9 }}>
                          Is there anything else you'd like to know?
                        </div>
                      )}
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                        {chips.map((q) => (
                          <button key={q} className="alta-chip"
                            onClick={() => {
                              setAskedTopics((prev) => [...prev, q]);
                              q === CALLBACK_TOPIC ? requestCallback() : sendMessage(q);
                            }}
                            style={{ background: "#fff", border: `1px solid #d4d9ec`, color: NAVY, borderRadius: 99, padding: "7px 13px", fontSize: 13, cursor: "pointer", transition: "all .15s ease", display: "inline-flex", alignItems: "center", gap: 6 }}>
                            {q === CALLBACK_TOPIC && <Phone size={13} />}
                            {q}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Input */}
              <div style={{ borderTop: "1px solid #eceef6", padding: 12, background: "#fff" }}>
                <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
                  <textarea className="alta-input" value={input} onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                    placeholder="Type your question…" rows={1}
                    style={{ flex: 1, resize: "none", maxHeight: 90, padding: "10px 12px", borderRadius: 12, border: "1px solid #d4d9ec", fontSize: 14, fontFamily: "inherit", lineHeight: 1.4 }} />
                  <button className="alta-send" onClick={() => sendMessage()} disabled={loading || !input.trim()} aria-label="Send message"
                    style={{ width: 42, height: 42, borderRadius: 12, border: "none", cursor: loading || !input.trim() ? "default" : "pointer", background: loading || !input.trim() ? "#c3cae0" : NAVY, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "filter .15s ease" }}>
                    <Send size={18} />
                  </button>
                </div>
                <div style={{ fontSize: 10.5, color: "#9aa2c4", textAlign: "center", marginTop: 7 }}>
                  AI assistant · for testing · verify details with a counsellor
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
