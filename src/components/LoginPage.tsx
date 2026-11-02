"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Bot, LogIn } from "lucide-react";
import { motion } from "framer-motion";

export default function LoginPage() {
  const handleLogin = () => {
    window.location.href = "/api/auth/login";
  };

  return (
    <div className="relative flex items-center justify-center min-h-screen bg-[#09090b] overflow-hidden">
      {/* Background Orbs */}
      <div className="absolute top-0 -left-4 w-72 h-72 bg-indigo-500 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-blob" />
      <div className="absolute top-0 -right-4 w-72 h-72 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-blob animation-delay-2000" />
      <div className="absolute -bottom-8 left-20 w-72 h-72 bg-pink-500 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-blob animation-delay-4000" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <Card className="w-[420px] border-zinc-800/50 bg-zinc-900/50 backdrop-blur-xl text-zinc-100 shadow-2xl">
          <CardHeader className="text-center pb-2">
            <div className="flex justify-center mb-4">
              <div className="p-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 shrink-0">
                <img src="https://i.imgur.com/8yhxfpq.png" className="w-8 h-8 shrink-0 object-contain aspect-square" alt="Shiro Logo" />
              </div>
            </div>
            <CardTitle className="text-2xl font-bold tracking-tight">Shiro Ticket</CardTitle>
            <CardDescription className="text-zinc-400">
              Faça login com sua conta do Discord para gerenciar seus tickets.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-4 pb-8">
            <div className="space-y-3">
              <Button 
                onClick={handleLogin} 
                className="w-full h-12 bg-[#5865F2] hover:bg-[#4752C4] text-white font-semibold transition-all shadow-lg shadow-indigo-500/20 group"
              >
                <LogIn className="w-5 h-5 mr-2" />
                Entrar com Discord
              </Button>

              <Button 
                variant="outline"
                onClick={() => window.open("https://discord.com/api/oauth2/authorize?client_id=1452768777585299486&permissions=1452768777585299486&scope=bot%20applications.commands", "_blank")}
                className="w-full h-12 border-zinc-800 bg-zinc-900/50 hover:bg-zinc-800 text-zinc-300 hover:text-white transition-all"
              >
                <Bot className="w-5 h-5 mr-2" />
                Adicionar o Bot
              </Button>
            </div>

            <div className="text-center">
              <p className="text-xs text-zinc-500 px-8">
                Ao entrar, você concorda com nossos termos e autoriza o acesso às suas informações básicas de perfil e servidores.
              </p>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
