"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Bot, ChevronRight, LogOut, ShieldCheck, Server, RotateCcw, Plus } from "lucide-react";
import { motion } from "framer-motion";

const BOT_CLIENT_ID = "1452768777585299486";

interface Guild {
  id: string;
  name: string;
  icon: string | null;
  hasBot?: boolean;
}

interface GuildSelectionProps {
  guilds: Guild[];
  onSelect: (guildId: string) => void;
  user: any;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export default function GuildSelection({ guilds, onSelect, user, onRefresh, isRefreshing }: GuildSelectionProps) {
  const getInviteUrl = (guildId?: string) => {
    return `https://discord.com/api/oauth2/authorize?client_id=${BOT_CLIENT_ID}&permissions=8&scope=bot%20applications.commands${guildId ? `&guild_id=${guildId}` : ''}`;
  };

  return (
    <div className="relative flex items-center justify-center min-h-screen bg-[#09090b] overflow-hidden p-3 sm:p-6">
      {/* Background Orbs */}
      <div className="absolute top-0 -left-4 w-72 h-72 bg-indigo-500 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-blob" />
      <div className="absolute top-0 -right-4 w-72 h-72 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-blob animation-delay-2000" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-2xl z-10"
      >
        <Card className="border-zinc-800/50 bg-zinc-900/50 backdrop-blur-xl text-zinc-100 shadow-2xl">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800/50 pb-5 sm:pb-6 px-4 sm:px-6">
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              <div className="p-2.5 sm:p-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 shrink-0">
                <img src="https://i.imgur.com/8yhxfpq.png" className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 object-contain" alt="Logo" />
              </div>
              <div className="min-w-0">
                <CardTitle className="text-xl sm:text-2xl font-bold tracking-tight">Seus Servidores</CardTitle>
                <CardDescription className="text-zinc-400 text-xs sm:text-sm">
                  Selecione um servidor para gerenciar os tickets.
                </CardDescription>
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto pt-2 sm:pt-0 border-t border-zinc-800/40 sm:border-t-0">
              {onRefresh && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onRefresh}
                  disabled={isRefreshing}
                  className="border-zinc-800 bg-zinc-950/50 hover:bg-zinc-800 text-zinc-300 gap-1.5 text-xs h-9 flex-1 sm:flex-initial"
                  title="Sincronizar Lista de Servidores"
                >
                  <RotateCcw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-indigo-400" : ""}`} />
                  <span>Sincronizar</span>
                </Button>
              )}

              <div className="flex items-center gap-2.5 bg-zinc-950/50 p-1.5 sm:p-2 rounded-xl border border-zinc-800/50 shrink-0">
                <img
                  src={`https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png`}
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-zinc-800 shrink-0"
                  alt={user.username}
                />
                <div className="flex flex-col items-start pr-1 sm:pr-2 min-w-0">
                  <span className="text-xs font-bold leading-none truncate max-w-[110px] sm:max-w-[140px]">{user.username}</span>
                  <a href="/api/auth/logout" className="text-[10px] text-red-400 hover:text-red-300 transition-colors mt-1 flex items-center gap-1">
                    <LogOut className="w-2.5 h-2.5" /> Sair
                  </a>
                </div>
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-5 sm:pt-6 px-4 sm:px-6">
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                {guilds.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-zinc-500">
                    <Server className="w-12 h-12 mb-4 opacity-20" />
                    <p className="text-sm">Nenhum servidor encontrado onde você tenha permissão administrativa.</p>
                    <Button
                      variant="link"
                      className="text-indigo-400 mt-2"
                      onClick={() => window.open(getInviteUrl(), "_blank")}
                    >
                      Adicionar Bot a um Servidor
                    </Button>
                  </div>
                ) : (
                  guilds.map((guild) => {
                    const hasBot = guild.hasBot !== false;
                    return (
                      <div
                        key={guild.id}
                        onClick={() => {
                          if (hasBot) {
                            onSelect(guild.id);
                          } else {
                            window.open(getInviteUrl(guild.id), "_blank");
                          }
                        }}
                        className={`flex items-center justify-between p-3.5 sm:p-4 rounded-xl border transition-all cursor-pointer group ${hasBot
                          ? "bg-zinc-950/30 border-zinc-800/50 hover:bg-zinc-800/50 hover:border-indigo-500/50"
                          : "bg-indigo-950/10 border-indigo-500/20 hover:bg-indigo-900/20 hover:border-indigo-500/40"
                          }`}
                      >
                        <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                          {guild.icon ? (
                            <img
                              src={`https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.png`}
                              className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl shadow-lg group-hover:scale-105 transition-transform shrink-0"
                              alt={guild.name}
                            />
                          ) : (
                            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-zinc-800 flex items-center justify-center group-hover:scale-105 transition-transform shadow-lg shrink-0">
                              <span className="text-base sm:text-lg font-bold text-zinc-500">
                                {guild.name.charAt(0)}
                              </span>
                            </div>
                          )}
                          <div className="flex flex-col items-start min-w-0 flex-1 pr-2">
                            <span className="font-bold text-zinc-200 group-hover:text-white transition-colors truncate w-full text-sm sm:text-base">
                              {guild.name}
                            </span>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              {hasBot ? (
                                <>
                                  <ShieldCheck className="w-3 h-3 text-emerald-500 shrink-0" />
                                  <span className="text-[10px] text-emerald-400 font-semibold tracking-wider uppercase">ATIVO</span>
                                </>
                              ) : (
                                <>
                                  <Bot className="w-3 h-3 text-indigo-400 shrink-0" />
                                  <span className="text-[10px] text-indigo-400 font-semibold tracking-wider uppercase">Bot Ausente</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        {hasBot ? (
                          <ChevronRight className="w-5 h-5 text-zinc-600 group-hover:text-indigo-500 group-hover:translate-x-1 transition-all shrink-0" />
                        ) : (
                          <Button
                            size="sm"
                            className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs h-8 px-2.5 sm:px-3 gap-1 sm:gap-1.5 rounded-lg shadow-md shrink-0"
                            onClick={(e) => {
                              e.stopPropagation();
                              window.open(getInviteUrl(guild.id), "_blank");
                            }}
                          >
                            <Plus className="w-3.5 h-3.5" /> <span className="hidden xs:inline">Adicionar Bot</span><span className="xs:hidden">Adicionar</span>
                          </Button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {guilds.length > 0 && (
                <Button
                  variant="outline"
                  onClick={() => {
                    window.open(getInviteUrl(), "_blank");
                    if (onRefresh) setTimeout(() => onRefresh(), 3000);
                  }}
                  className="w-full border-zinc-800 bg-zinc-950/30 hover:bg-zinc-800/50 text-zinc-400 hover:text-zinc-100 transition-all border-dashed"
                >
                  <Bot className="w-4 h-4 mr-2" />
                  Adicionar Bot a outro servidor
                </Button>
              )}
            </div>

            <div className="mt-8 pt-6 border-t border-zinc-800/50 flex justify-center">
              <p className="text-xs text-zinc-500 flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5" />
                Apenas servidores onde você tem permissão administrativa são exibidos.
              </p>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
