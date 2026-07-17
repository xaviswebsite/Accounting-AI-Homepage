import React, { useState, useRef, useEffect } from "react";
import { useAiChat } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Send, Bot, User, Sparkles, Loader2 } from "lucide-react";

function formatMarkdown(text: string) {
  // Convert **text** to <strong>text</strong>
  let html = text.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
  // Convert newlines to <br/>
  html = html.replace(/\n/g, "<br/>");
  return html;
}

export default function AiAssistant() {
  const [messages, setMessages] = useState<{ role: "user" | "assistant", content: string }[]>([]);
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  
  const chatMutation = useAiChat();

  const suggestedQuestions = [
    "What is my compliance status?",
    "Explain my AI ratio",
    "How are my haircuts calculated?",
    "What should I do to improve?"
  ];

  const handleSend = (text: string) => {
    if (!text.trim() || chatMutation.isPending) return;

    const userMessage = { role: "user" as const, content: text.trim() };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");

    chatMutation.mutate(
      { data: { message: text.trim() } },
      {
        onSuccess: (data) => {
          setMessages((prev) => [
            ...prev,
            { role: "assistant", content: data.reply }
          ]);
        },
        onError: (err: any) => {
          const serverReply = err?.reply ?? err?.response?.data?.reply;
          const msg = serverReply
            ?? "I encountered an error contacting the AI. Please check your API key quota and try again.";
          setMessages((prev) => [...prev, { role: "assistant", content: msg }]);
        }
      }
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSend(input);
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, chatMutation.isPending]);

  return (
    <div className="flex flex-col h-[calc(100vh-100px)] gap-6 max-w-4xl mx-auto w-full">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-3">
          <Sparkles className="h-8 w-8 text-primary" />
          AI Accounting Assistant
        </h1>
        <p className="text-muted-foreground mt-1">Ask questions about your regulatory data and compliance metrics</p>
      </header>

      <Card className="flex-1 flex flex-col overflow-hidden border shadow-sm relative">
        <div ref={scrollRef} className="flex-1 p-6 overflow-y-auto">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center space-y-6 mt-20">
              <div className="size-16 rounded-full bg-primary/10 flex items-center justify-center mb-2">
                <Bot className="size-8 text-primary" />
              </div>
              <h2 className="text-xl font-semibold">How can I help you today?</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-2xl mt-4">
                {suggestedQuestions.map((q) => (
                  <button
                    key={q}
                    onClick={() => handleSend(q)}
                    className="p-4 border rounded-xl bg-card hover:bg-muted/50 text-sm text-left transition-colors font-medium border-border/80 shadow-sm"
                  >
                    "{q}"
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-6 pb-6">
              {messages.map((msg, i) => (
                <div
                  key={i}
                  className={`flex items-start gap-4 ${
                    msg.role === "assistant" ? "" : "flex-row-reverse"
                  }`}
                >
                  <div className={`size-8 shrink-0 rounded-full flex items-center justify-center ${
                    msg.role === "assistant" ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
                  }`}>
                    {msg.role === "assistant" ? <Bot size={18} /> : <User size={18} />}
                  </div>
                  <div
                    className={`px-5 py-3.5 rounded-2xl max-w-[80%] text-sm ${
                      msg.role === "assistant"
                        ? "bg-muted/50 border border-border/50 text-foreground"
                        : "bg-primary text-primary-foreground"
                    }`}
                    dangerouslySetInnerHTML={{ __html: formatMarkdown(msg.content) }}
                  />
                </div>
              ))}
              
              {chatMutation.isPending && (
                <div className="flex items-start gap-4">
                  <div className="size-8 shrink-0 rounded-full flex items-center justify-center bg-primary/20 text-primary">
                    <Bot size={18} />
                  </div>
                  <div className="px-5 py-4 rounded-2xl bg-muted/50 border border-border/50 text-foreground flex items-center gap-3">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    <span className="text-sm text-muted-foreground">Analyzing your data...</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="p-4 bg-background border-t">
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 max-w-4xl mx-auto relative"
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about haircuts, net capital, or your current ratio..."
              className="flex-1 bg-muted/50 pr-12 rounded-xl h-12"
              disabled={chatMutation.isPending}
            />
            <Button 
              type="submit" 
              size="icon"
              disabled={!input.trim() || chatMutation.isPending}
              className="absolute right-1.5 h-9 w-9 rounded-lg"
            >
              <Send className="size-4" />
            </Button>
          </form>
          <div className="text-center mt-2">
            <span className="text-[10px] text-muted-foreground">AI can make mistakes. Always verify compliance answers against SEC rules.</span>
          </div>
        </div>
      </Card>
    </div>
  );
}
