"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, Save, LogOut, Smile, Layout, Settings, Ticket, Eye, MessageSquare, Palette, ShieldCheck, Bot, Send, GripVertical, CheckCircle2, Circle, Download, Upload, FileJson, ChevronRight, ChevronLeft, RotateCcw, Star, Search, Hash, User, Blocks, GraduationCap, Sparkles } from "lucide-react";
import { type V2Message } from "discord-builder";
import TicketMessageBuilder from "@/components/builder/TicketMessageBuilder";
import Tutorial from "@/components/Tutorial";
import { TICKET_TUTORIAL_STEPS } from "@/components/tutorialSteps";
import { embedToV2 } from "@/lib/ticketV2";
import { TicketAppearanceTab, TicketWelcomePreview, CategoryTicketOverride } from "@/components/TicketAppearance";
import { toast } from "sonner";
import { ITicketConfig } from "@/models/TicketConfig";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import GuildSelection from "./GuildSelection";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkBreaks from "remark-breaks";

import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

// --- Components ---

function HybridSelect({ value, onChange, options, placeholder, icon: Icon, type = "channel", multiple = false }: any) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const [resolvedItems, setResolvedItems] = useState<any[]>([]);

  const valuesArray = multiple
    ? (typeof value === 'string' && value ? value.split(',').map(v => v.trim()).filter(Boolean) : (Array.isArray(value) ? value : []))
    : (value ? [value] : []);

  useEffect(() => {
    valuesArray.forEach(val => {
      if (!options.find((o: any) => o.id === val) && !resolvedItems.find(r => r.id === val)) {
        if (/^\d{17,20}$/.test(val)) {
          fetch(`/api/users?userId=${val}`)
            .then(res => res.json())
            .then(data => {
              if (data && data.name) {
                setResolvedItems(prev => [...prev, { id: data.id, name: data.name, color: null }]);
              }
            })
            .catch(console.error);
        }
      }
    });
  }, [value, options]);

  const filtered = options.filter((opt: any) =>
    opt.name.toLowerCase().includes(search.toLowerCase()) ||
    opt.id.includes(search)
  );

  const selectedOptions = valuesArray.map(val => {
    const opt = options.find((o: any) => o.id === val);
    const resolved = resolvedItems.find((r: any) => r.id === val);
    return opt || resolved || { id: val, name: val, color: null };
  });

  const handleSelect = (id: string) => {
    if (multiple) {
      if (valuesArray.includes(id)) {
        onChange(valuesArray.filter(v => v !== id).join(','));
      } else {
        onChange([...valuesArray, id].join(','));
      }
    } else {
      onChange(id);
      setOpen(false);
    }
    setSearch("");
  };

  const handleRemove = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (multiple) {
      onChange(valuesArray.filter(v => v !== id).join(','));
    } else {
      onChange("");
    }
  };

  return (
    <div className="relative w-full group/hybrid">
      <div className={cn(
        "relative flex items-center bg-zinc-950/50 border border-zinc-800 rounded-lg min-h-10 transition-all overflow-hidden",
        (isFocused || open) ? "border-indigo-500/50 ring-1 ring-indigo-500/20" : "hover:border-zinc-700"
      )}>
        {!multiple && (
          <div className="pl-3 flex items-center justify-center shrink-0">
            {selectedOptions.length > 0 ? (
              type === "channel" ? <Hash className="w-4 h-4 text-indigo-400" /> : <ShieldCheck className="w-4 h-4" style={{ color: selectedOptions[0].color ? `#${selectedOptions[0].color.toString(16).padStart(6, '0')}` : '#818cf8' }} />
            ) : (
              <Icon className="w-4 h-4 text-zinc-500" />
            )}
          </div>
        )}

        <div className="relative flex-1 h-full py-1.5 px-2 flex flex-wrap gap-1.5 items-center">
          {multiple && selectedOptions.map(opt => (
            <div key={opt.id} className="flex items-center gap-1 bg-zinc-900 border border-zinc-700/50 px-2 py-0.5 rounded text-[10px]">
              <span className="truncate max-w-[100px] text-zinc-300">{opt.name}</span>
              <button 
                onClick={(e) => handleRemove(opt.id, e)}
                className="hover:text-red-400 text-zinc-500 transition-colors ml-1"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}

          <div className="relative flex-1 min-w-[100px] h-7">
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              onFocus={() => { setIsFocused(true); setOpen(true); }}
              onBlur={() => setTimeout(() => setIsFocused(false), 200)}
              className={cn(
                "absolute inset-0 w-full bg-transparent border-none h-full px-2 text-xs font-mono outline-none placeholder:text-zinc-600 text-zinc-200 transition-opacity",
                (!multiple && !isFocused && selectedOptions.length > 0) ? "opacity-0" : "opacity-100"
              )}
              placeholder={valuesArray.length === 0 ? (placeholder || "ID ou selecione...") : (multiple ? "Adicionar..." : "")}
            />

            {!multiple && !isFocused && selectedOptions.length > 0 && (
              <div className="absolute inset-0 flex items-center px-2 pointer-events-none animate-in fade-in duration-200">
                <span className="text-xs font-medium text-zinc-200 truncate">
                  {selectedOptions[0].name}
                  <span className="ml-2 text-[10px] font-mono text-zinc-500">({selectedOptions[0].id})</span>
                </span>
              </div>
            )}
          </div>
        </div>

        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-10 w-10 shrink-0 self-start rounded-none border-l border-zinc-800 hover:bg-zinc-800 text-zinc-500 hover:text-indigo-400 transition-colors"
            >
              <ChevronRight className={cn("h-4 w-4 transition-transform", open && "rotate-90")} />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[320px] p-0 bg-zinc-900 border-zinc-800 shadow-2xl" align="end" sideOffset={8}>
            <div className="max-h-[250px] overflow-y-auto p-1 custom-scrollbar">
              {filtered.length === 0 ? (
                <div className="py-8 text-center text-[10px] text-zinc-500 uppercase tracking-widest font-bold">Nenhum resultado</div>
              ) : (
                filtered.map((opt: any) => {
                  const isSelected = valuesArray.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      onClick={() => handleSelect(opt.id)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm transition-all hover:bg-zinc-800 group/item",
                        isSelected ? "bg-indigo-500/10 text-indigo-400" : "text-zinc-300"
                      )}
                    >
                      <div className="shrink-0">
                        {type === "channel" ? (
                          <Hash className="w-3.5 h-3.5 opacity-40 group-hover/item:opacity-100 transition-opacity" />
                        ) : (
                          <ShieldCheck
                            className="w-3.5 h-3.5 opacity-40 group-hover/item:opacity-100 transition-opacity"
                            style={{ color: opt.color ? `#${opt.color.toString(16).padStart(6, '0')}` : undefined }}
                          />
                        )}
                      </div>
                      <div className="flex flex-col items-start overflow-hidden py-0.5">
                        <span className="truncate font-medium text-xs">{opt.name}</span>
                        <span className="text-[9px] font-mono opacity-30 group-hover/item:opacity-60">{opt.id}</span>
                      </div>
                      {isSelected && <CheckCircle2 className="ml-auto w-3.5 h-3.5 text-indigo-500" />}
                    </button>
                  );
                })
              )}
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}

function SortableItem({ id, children, handle = false }: { id: string, children: React.ReactNode, handle?: boolean }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : undefined,
    opacity: isDragging ? 0.5 : undefined,
  };

  return (
    <div ref={setNodeRef} style={style} className={cn(isDragging && "relative z-50")}>
      {React.isValidElement(children)
        ? React.cloneElement(children as React.ReactElement<any>, {
          dragHandleProps: handle ? { ...attributes, ...listeners } : undefined,
          isDragging
        })
        : children}
    </div>
  );
}

function OptionItem({ opt, optIndex, catIndex, qIndex, config, setConfig, dragHandleProps }: any) {
  return (
    <div className="flex gap-2 items-center group/opt">
      <div {...dragHandleProps} className="cursor-grab active:cursor-grabbing text-zinc-600 hover:text-zinc-400 transition-colors">
        <GripVertical className="w-4 h-4" />
      </div>
      <Input
        placeholder="Opção"
        maxLength={80}
        value={opt.label}
        onChange={e => {
          const newCats = [...(config.categories || [])];
          newCats[catIndex].questions![qIndex].options![optIndex].label = e.target.value;
          newCats[catIndex].questions![qIndex].options![optIndex].value = e.target.value.toLowerCase().replace(/\s+/g, "_").slice(0, 50);
          setConfig({ ...config, categories: newCats });
        }}
        className="h-8 text-xs bg-zinc-900/50 border-zinc-800 flex-1 px-2"
      />
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 text-zinc-600 hover:text-red-400"
        onClick={() => {
          const newCats = [...(config.categories || [])];
          newCats[catIndex].questions![qIndex].options = newCats[catIndex].questions![qIndex].options!.filter((_: any, i: number) => i !== optIndex);
          setConfig({ ...config, categories: newCats });
        }}
      >
        <Trash2 className="w-3.5 h-3.5" />
      </Button>
    </div>
  );
}

function QuestionCard({ q, qIndex, catIndex, config, setConfig, dragHandleProps, handleOptionDragEnd, sensors }: any) {
  return (
    <div className="p-4 bg-zinc-950/30 rounded-xl border border-zinc-800/80 space-y-3 relative group/q">
      <div className="flex justify-between items-start gap-3">
        <div className="flex items-center gap-2 flex-1">
          <div {...dragHandleProps} className="cursor-grab active:cursor-grabbing text-zinc-600 hover:text-zinc-400 transition-colors">
            <GripVertical className="w-4 h-4" />
          </div>
          <div className="flex-1 space-y-1.5">
            <Label className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest ml-1">Pergunta (Máx 45)</Label>
            <Input
              placeholder="Digite a pergunta aqui..."
              maxLength={45}
              value={q.label}
              onChange={e => {
                const newCats = [...(config.categories || [])];
                newCats[catIndex].questions![qIndex].label = e.target.value;
                setConfig({ ...config, categories: newCats });
              }}
              className="h-9 text-sm bg-zinc-900/50 border-zinc-800 px-3"
            />
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="ghost"
            size="sm"
            className={cn(
              "h-8 px-2.5 text-[10px] gap-1.5 transition-all font-bold",
              q.required ? "text-indigo-400 bg-indigo-500/10 hover:bg-indigo-500/20" : "text-zinc-500 hover:text-zinc-400 hover:bg-zinc-800"
            )}
            onClick={() => {
              const newCats = [...(config.categories || [])];
              newCats[catIndex].questions![qIndex].required = !q.required;
              setConfig({ ...config, categories: newCats });
            }}
          >
            {q.required ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />}
            {q.required ? "Obrigatório" : "Opcional"}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-zinc-600 hover:text-red-400 opacity-0 group-hover/q:opacity-100 transition-opacity"
            onClick={() => {
              const newCats = [...(config.categories || [])];
              newCats[catIndex].questions = newCats[catIndex].questions!.filter((_: any, i: number) => i !== qIndex);
              setConfig({ ...config, categories: newCats });
            }}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1.5 min-w-0">
          <Label className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest ml-1">Placeholder</Label>
          <Input
            placeholder="Ex: Digite sua resposta..."
            maxLength={100}
            value={q.placeholder}
            onChange={e => {
              const newCats = [...(config.categories || [])];
              newCats[catIndex].questions![qIndex].placeholder = e.target.value;
              setConfig({ ...config, categories: newCats });
            }}
            className="h-9 text-sm bg-zinc-900/50 border-zinc-800 w-full px-3"
          />
        </div>
        <div className="space-y-1.5 min-w-0">
          <Label className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest ml-1">Tipo de Resposta</Label>
          <Select
            value={q.style}
            onValueChange={v => {
              const newCats = [...(config.categories || [])];
              newCats[catIndex].questions![qIndex].style = v as any;
              if (v === "checkbox") {
                newCats[catIndex].questions![qIndex].minValues = 1;
                newCats[catIndex].questions![qIndex].maxValues = 1;
              }
              setConfig({ ...config, categories: newCats });
            }}
          >
            <SelectTrigger className="h-9 text-sm bg-zinc-900/50 border-zinc-800 w-full overflow-hidden px-3">
              <SelectValue className="truncate" />
            </SelectTrigger>
            <SelectContent className="bg-zinc-900 border-zinc-800 text-zinc-100">
              <SelectItem value="short">Resposta Curta</SelectItem>
              <SelectItem value="paragraph">Parágrafo</SelectItem>
              <SelectItem value="radio">Seleção Única</SelectItem>
              <SelectItem value="checkbox">Múltipla Escolha</SelectItem>
              <SelectItem value="checkbox_single">Checkbox</SelectItem>
              <SelectItem value="file">Upload de Arquivo</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {(q.style === "checkbox" || q.style === "file") && (
        <div className="grid grid-cols-2 gap-3 pt-1">
          <div className="space-y-1.5">
            <Label className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest ml-1">Mínimo</Label>
            <Input
              type="number"
              min={0}
              max={10}
              value={q.minValues || 0}
              onChange={e => {
                const val = Math.max(0, Math.min(10, parseInt(e.target.value) || 0));
                const newCats = [...(config.categories || [])];
                newCats[catIndex].questions![qIndex].minValues = val;
                setConfig({ ...config, categories: newCats });
              }}
              className="h-9 text-sm bg-zinc-900/50 border-zinc-800 px-3"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest ml-1">Máximo</Label>
            <Input
              type="number"
              min={0}
              max={10}
              value={q.maxValues || 0}
              onChange={e => {
                const val = Math.max(0, Math.min(10, parseInt(e.target.value) || 0));
                const newCats = [...(config.categories || [])];
                newCats[catIndex].questions![qIndex].maxValues = val;
                setConfig({ ...config, categories: newCats });
              }}
              className="h-9 text-sm bg-zinc-900/50 border-zinc-800 px-3"
            />
          </div>
        </div>
      )}

      {(q.style === "radio" || q.style === "checkbox") && (
        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-between">
            <Label className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest ml-1">Opções de Escolha</Label>
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-[11px] px-2.5"
              disabled={q.options?.length >= 10}
              onClick={() => {
                if (q.options?.length >= 10) {
                  toast.error("Limite de 10 opções atingido.");
                  return;
                }
                const newCats = [...(config.categories || [])];
                const questions = [...(newCats[catIndex].questions || [])];
                questions[qIndex].options = [...(questions[qIndex].options || []), { label: "", value: "" }];
                newCats[catIndex].questions = questions;
                setConfig({ ...config, categories: newCats });
              }}
            >
              <Plus className="w-3.5 h-3.5 mr-1" /> Add Opção
            </Button>
          </div>

          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={(e) => handleOptionDragEnd(catIndex, qIndex, e)}
          >
            <SortableContext
              items={q.options?.map((_: any, i: number) => `opt-${catIndex}-${qIndex}-${i}`) || []}
              strategy={verticalListSortingStrategy}
            >
              <div className="grid grid-cols-1 gap-2">
                {q.options?.map((opt: any, optIndex: number) => (
                  <SortableItem key={`opt-${catIndex}-${qIndex}-${optIndex}`} id={`opt-${catIndex}-${qIndex}-${optIndex}`} handle={true}>
                    <OptionItem
                      opt={opt}
                      optIndex={optIndex}
                      catIndex={catIndex}
                      qIndex={qIndex}
                      config={config}
                      setConfig={setConfig}
                    />
                  </SortableItem>
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </div>
      )}
    </div>
  );
}

function CategoryCard({
  cat,
  index,
  config,
  setConfig,
  removeCategory,
  handleQuestionDragEnd,
  handleOptionDragEnd,
  sensors,
  emojis,
  emojiSearch,
  setEmojiSearch,
  filteredServerEmojis,
  filteredCommonEmojis,
  dragHandleProps,
  serverRoles = [],
  serverCategories = []
}: any) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="group relative"
    >
      <Card className="bg-zinc-900/40 border-zinc-800/50 backdrop-blur-sm group-hover:border-zinc-700/50 transition-all overflow-hidden">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row gap-6">
            <div className="flex flex-col items-center gap-3 shrink-0">
              <div {...dragHandleProps} className="cursor-grab active:cursor-grabbing text-zinc-600 hover:text-zinc-400 transition-colors mb-1">
                <GripVertical className="w-5 h-5" />
              </div>
              <Dialog>
                <DialogTrigger asChild>
                  <button className="w-16 h-16 rounded-2xl bg-zinc-950/80 border border-zinc-800 flex items-center justify-center text-2xl hover:border-indigo-500/50 transition-all shadow-inner group/emoji relative overflow-hidden">
                    {cat.emoji?.includes("<") && cat.emoji.match(/:(\d+)>/) ? (
                      <img src={`https://cdn.discordapp.com/emojis/${cat.emoji.match(/:(\d+)>/)?.[1]}.${cat.emoji.startsWith("<a:") ? "gif" : "png"}`} className="w-10 h-10 object-contain" alt="Emoji" />
                    ) : (
                      <span className="text-3xl">{cat.emoji || "🎫"}</span>
                    )}
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/emoji:opacity-100 flex items-center justify-center transition-opacity backdrop-blur-[2px]">
                      <Smile className="w-6 h-6 text-white" />
                    </div>
                  </button>
                </DialogTrigger>
                <DialogContent className="bg-zinc-900 border-zinc-800 text-zinc-100 sm:max-w-[450px]">
                  <DialogHeader>
                    <DialogTitle className="font-heading">Escolher Emoji</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 py-2">
                    <Input
                      placeholder="Buscar emoji..."
                      value={emojiSearch}
                      onChange={e => setEmojiSearch(e.target.value)}
                      className="bg-zinc-950 border-zinc-800 h-9 text-sm"
                    />
                    <div className="space-y-4 max-h-[350px] overflow-y-auto pr-2 custom-scrollbar">
                      <div className="space-y-2">
                        <h4 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">Do Servidor</h4>
                        <div className="grid grid-cols-6 gap-2 p-2 bg-zinc-950/50 rounded-xl border border-zinc-800/50 min-h-[60px]">
                          {filteredServerEmojis.map((emoji: any) => (
                            <button
                              key={emoji.id}
                              onClick={() => {
                                const newCats = [...(config.categories || [])];
                                newCats[index].emoji = emoji.identifier;
                                setConfig({ ...config, categories: newCats });
                                toast.success("Emoji atualizado!");
                              }}
                              className="aspect-square hover:bg-zinc-800 rounded-lg flex items-center justify-center transition-all p-2 group/e"
                              title={emoji.name}
                            >
                              <img src={emoji.url} alt={emoji.name} className="w-8 h-8 object-contain group-hover/e:scale-110 transition-transform" />
                            </button>
                          ))}
                          {emojis.length === 0 && (
                            <div className="col-span-6 flex items-center justify-center py-4 text-[11px] text-zinc-600 italic">
                              {!config.guildId ? "Configure o ID do Servidor para ver emojis." : "Nenhum emoji encontrado no servidor."}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="space-y-2">
                        <h4 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">Padrões / Comuns</h4>
                        <div className="grid grid-cols-6 gap-2 p-2 bg-zinc-950/50 rounded-xl border border-zinc-800/50">
                          {filteredCommonEmojis.map((emoji: string) => (
                            <button
                              key={emoji}
                              onClick={() => {
                                const newCats = [...(config.categories || [])];
                                newCats[index].emoji = emoji;
                                setConfig({ ...config, categories: newCats });
                                toast.success("Emoji atualizado!");
                              }}
                              className="aspect-square hover:bg-zinc-800 rounded-lg flex items-center justify-center text-xl transition-all group/e"
                            >
                              <span className="group-hover/e:scale-125 transition-transform">{emoji}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
              <span className="text-[10px] font-bold text-zinc-600 uppercase tracking-tighter">Ícone</span>
            </div>

            <div className="flex-1 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-[10px] font-bold text-zinc-500 uppercase ml-1 tracking-widest">
                    Nome (Máx {config.componentType === "select" ? 25 : 80})
                  </Label>
                  <Input
                    value={cat.name}
                    maxLength={config.componentType === "select" ? 25 : 80}
                    onChange={e => {
                      const newCats = [...(config.categories || [])];
                      newCats[index].name = e.target.value;
                      setConfig({ ...config, categories: newCats });
                    }}
                    className="bg-zinc-950/50 border-zinc-800 h-10"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[10px] font-bold text-zinc-500 uppercase ml-1 tracking-widest">Emoji (ID)</Label>
                  <Input
                    value={cat.emoji}
                    maxLength={100}
                    onChange={e => {
                      const newCats = [...(config.categories || [])];
                      newCats[index].emoji = e.target.value;
                      setConfig({ ...config, categories: newCats });
                    }}
                    className="bg-zinc-950/50 border-zinc-800 h-10 font-mono"
                    placeholder="<:emoji:id>"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[10px] font-bold text-zinc-500 uppercase ml-1 tracking-widest">Cargo ou User de Suporte</Label>
                  <HybridSelect
                    value={cat.roleId || ""}
                    onChange={(v: string) => {
                      const newCats = [...(config.categories || [])];
                      newCats[index].roleId = v;
                      setConfig({ ...config, categories: newCats });
                    }}
                    options={serverRoles}
                    placeholder="Selecione um cargo..."
                    type="role"
                    icon={ShieldCheck}
                    multiple={true}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] font-bold text-zinc-500 uppercase ml-1 tracking-widest">Descrição (Máx 50)</Label>
                <Input
                  value={cat.description}
                  maxLength={50}
                  onChange={e => {
                    const newCats = [...(config.categories || [])];
                    newCats[index].description = e.target.value;
                    setConfig({ ...config, categories: newCats });
                  }}
                  className="bg-zinc-950/50 border-zinc-800 h-10"
                  placeholder="Ex: Obtenha suporte com nossos atendentes"
                />
              </div>
              <CategoryTicketOverride cat={cat} index={index} config={config} setConfig={setConfig} serverCategories={serverCategories} />
            </div>

            <div className="flex md:flex-col justify-end gap-2 shrink-0">
              <Button
                variant="ghost"
                size="icon"
                className="text-zinc-500 hover:text-red-400 hover:bg-red-400/10 h-10 w-10"
                onClick={() => removeCategory(cat.id)}
              >
                <Trash2 className="w-5 h-5" />
              </Button>
            </div>
          </div>

          <div className="mt-2 pt-2 border-t border-zinc-800/30">
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-1">
                <MessageSquare className="w-3 h-3 text-indigo-500/80" />
                <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-tighter">Questões</span>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="h-6 text-[10px] border-zinc-800/50 hover:bg-zinc-800 transition-all px-2"
                onClick={() => {
                  const newCats = [...(config.categories || [])];
                  newCats[index].questions = [...(newCats[index].questions || []), { label: "", placeholder: "", style: "short", required: true }];
                  setConfig({ ...config, categories: newCats });
                }}
              >
                <Plus className="w-3 h-3 mr-1" /> Add
              </Button>
            </div>

            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={(e) => handleQuestionDragEnd(index, e)}
            >
              <SortableContext
                items={cat.questions?.map((_: any, i: number) => `q-${index}-${i}`) || []}
                strategy={verticalListSortingStrategy}
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-1">
                  {cat.questions?.map((q: any, qIndex: number) => (
                    <SortableItem key={`q-${index}-${qIndex}`} id={`q-${index}-${qIndex}`} handle={true}>
                      <QuestionCard
                        q={q}
                        qIndex={qIndex}
                        catIndex={index}
                        config={config}
                        setConfig={setConfig}
                        handleOptionDragEnd={handleOptionDragEnd}
                        sensors={sensors}
                      />
                    </SortableItem>
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// --- Main Dashboard ---

const COMMON_EMOJIS = [
  "🎫", "🛠️", "💰", "🚫", "✅", "❌", "❓", "📢", "💬", "🔒", "🔓", "🛡️", "🔧", "📦", "🎁", "🔥", "✨", "⭐", "🌈", "🎈", "🎉", "👑", "💎", "💻", "🎮", "📱", "🎵", "🎨", "📷", "🔍"
];

const DEFAULT_CONFIG: Partial<ITicketConfig> = {
  embedTitle: "Central de Suporte",
  embedDescription: "Clique no botão abaixo para abrir um ticket.",
  embedColor: "#5865f2",
  embedAuthorName: "",
  embedAuthorIcon: "",
  embedThumbnail: "",
  embedImage: "",
  embedFooterText: "",
  embedFooterIcon: "",
  embedTimestamp: true,
  componentType: "button",
  categories: [],
  allowedIds: [],
  adminIds: [],
  allowMemberAdd: true,
  ticketMode: "thread",
  messageMode: "embed",
  messageV2: { components: [] }
};

export default function Dashboard({ user }: { user: any }) {
  const [guilds, setGuilds] = useState<any[]>([]);
  const [panels, setPanels] = useState<ITicketConfig[]>([]);
  const [selectedGuildId, setSelectedGuildId] = useState("");
  const [selectedPanelId, setSelectedPanelId] = useState("");
  const [config, setConfig] = useState<Partial<ITicketConfig>>(DEFAULT_CONFIG);

  const [emojis, setEmojis] = useState<any[]>([]);
  const [serverChannels, setServerChannels] = useState<any[]>([]);
  const [serverRoles, setServerRoles] = useState<any[]>([]);
  // A API devolve canais de texto e categorias do Discord (type 4) juntos
  const textChannels = serverChannels.filter(c => c.type !== 4);
  const serverCategories = serverChannels.filter(c => c.type === 4);
  const [emojiSearch, setEmojiSearch] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("embed");
  const [isGuildSelected, setIsGuildSelected] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const [isRefreshingGuilds, setIsRefreshingGuilds] = useState(false);

  useEffect(() => {
    fetchGuilds();
  }, []);

  const fetchGuilds = async (forceRefresh = false, showToast = false) => {
    if (forceRefresh) {
      setIsRefreshingGuilds(true);
    } else {
      setIsLoading(true);
    }
    try {
      const res = await fetch(forceRefresh ? "/api/guilds?refresh=true" : "/api/guilds");
      const data = await res.json();
      if (Array.isArray(data)) {
        setGuilds(data);
        if (showToast) toast.success("Lista de servidores atualizada!");
      }
    } catch (error) {
      toast.error("Erro ao carregar servidores.");
    } finally {
      setIsLoading(false);
      setIsRefreshingGuilds(false);
    }
  };

  const fetchPanels = async (guildId: string) => {
    try {
      const res = await fetch(`/api/config?guildId=${guildId}`);
      const data = await res.json();
      if (Array.isArray(data)) {
        // Garantir que todos tenham ID e Nome, e remover duplicados por panelId
        const cleaned = data.map(p => ({
          ...p,
          panelId: p.panelId || "main",
          panelName: p.panelName || "Principal"
        }));

        const uniquePanels = cleaned.reduce((acc: ITicketConfig[], current) => {
          const x = acc.find(item => item.panelId === current.panelId);
          if (!x) {
            return acc.concat([current]);
          } else {
            return acc;
          }
        }, []);

        if (uniquePanels.length === 0) {
          uniquePanels.push({ ...DEFAULT_CONFIG, guildId, panelId: "main", panelName: "Principal" } as ITicketConfig);
        }

        setPanels(uniquePanels);

        const lastPanelId = localStorage.getItem(`lastPanelId_${guildId}`);
        if (lastPanelId && uniquePanels.find(p => p.panelId === lastPanelId)) {
          handlePanelChange(lastPanelId, uniquePanels);
        } else {
          handlePanelChange(uniquePanels[0].panelId, uniquePanels);
        }
      }
    } catch (error) {
      console.error("Failed to fetch panels");
    }
  };

  const handleGuildChange = async (guildId: string) => {
    setSelectedGuildId(guildId);
    localStorage.setItem("lastGuildId", guildId);
    setIsGuildSelected(true);
    await fetchPanels(guildId);
    await fetchEmojis(guildId);
    await fetchChannels(guildId);
    await fetchRoles(guildId);
  };

  const handlePanelChange = (panelId: string, panelsList = panels) => {
    setSelectedPanelId(panelId);
    localStorage.setItem(`lastPanelId_${selectedGuildId}`, panelId);
    const panel = panelsList.find(p => p.panelId === panelId);
    if (panel) {
      setConfig(panel);
    } else if (panelId === "new") {
      setConfig({ ...DEFAULT_CONFIG, guildId: selectedGuildId, panelId: `panel_${Math.random().toString(36).substr(2, 5)}`, panelName: "Novo Painel" });
    }
  };

  const fetchEmojis = async (guildId: string) => {
    try {
      const res = await fetch(`/api/emojis?guildId=${guildId}`);
      const data = await res.json();
      if (Array.isArray(data)) setEmojis(data);
    } catch (error) {
      console.error("Failed to fetch emojis");
    }
  };

  const fetchChannels = async (guildId: string) => {
    try {
      const res = await fetch(`/api/channels?guildId=${guildId}`);
      const data = await res.json();
      if (Array.isArray(data)) setServerChannels(data);
    } catch (error) {
      console.error("Failed to fetch channels");
    }
  };

  const fetchRoles = async (guildId: string) => {
    try {
      const res = await fetch(`/api/roles?guildId=${guildId}`);
      const data = await res.json();
      if (Array.isArray(data)) setServerRoles(data);
    } catch (error) {
      console.error("Failed to fetch roles");
    }
  };

  const handleSave = async () => {
    const payload = { ...config, guildId: config.guildId || selectedGuildId };

    if (!payload.guildId) {
      toast.error("Erro interno: guildId está vazio. Tente recarregar a página.");
      return;
    }
    if (!payload.panelId) {
      toast.error("O ID do Painel é obrigatório.");
      return;
    }
    if (!payload.channelId) {
      toast.error("O Canal do Painel é obrigatório.");
      return;
    }
    if (!payload.transcriptChannelId) {
      toast.error("O Canal de Transcripts é obrigatório.");
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const savedConfig = await res.json();
        toast.success("Configurações salvas!");

        // Update both the list and the current config directly from the server response
        setPanels(prev => {
          const index = prev.findIndex(p => p.panelId === savedConfig.panelId);
          if (index !== -1) {
            const newList = [...prev];
            newList[index] = savedConfig;
            return newList;
          }
          return [...prev, savedConfig];
        });
        setConfig(savedConfig);
        setSelectedPanelId(savedConfig.panelId);
      } else {
        toast.error("Erro ao salvar.");
      }
    } catch (error) {
      toast.error("Erro ao conectar com a API.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeploy = async () => {
    const payload = { ...config, guildId: config.guildId || selectedGuildId };

    if (!payload.guildId) {
      toast.error("Erro interno: guildId está vazio. Tente recarregar a página.");
      return;
    }
    if (!payload.panelId) {
      toast.error("O ID do Painel é obrigatório.");
      return;
    }
    if (!payload.channelId) {
      toast.error("O Canal do Painel é obrigatório. Configure na aba Configurações.");
      return;
    }
    if (!payload.transcriptChannelId) {
      toast.error("O Canal de Transcripts é obrigatório. Configure na aba Configurações.");
      return;
    }

    setIsSending(true);
    try {
      // 1. Salva automaticamente as alterações no banco antes de enviar
      const saveRes = await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!saveRes.ok) {
        const saveErr = await saveRes.json().catch(() => ({}));
        toast.error(saveErr.error || "Erro ao salvar antes de enviar.");
        setIsSending(false);
        return;
      }

      const savedConfig = await saveRes.json();
      setPanels((prev) => {
        const index = prev.findIndex((p) => p.panelId === savedConfig.panelId);
        if (index !== -1) {
          const newList = [...prev];
          newList[index] = savedConfig;
          return newList;
        }
        return [...prev, savedConfig];
      });
      setConfig(savedConfig);

      // 2. Envia o painel com o messageMode explicitamente informado
      const res = await fetch("/api/deploy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guildId: payload.guildId,
          panelId: payload.panelId,
          messageMode: savedConfig.messageMode || config.messageMode || "embed",
        }),
      });

      const deployData = await res.json().catch(() => ({}));
      if (res.ok) {
        toast.success("Painel enviado para o Discord!");
      } else {
        toast.error(deployData.error || "Erro ao enviar painel para o Discord.");
      }
    } catch (error: any) {
      toast.error("Erro ao conectar com o bot: " + (error?.message || ""));
    } finally {
      setIsSending(false);
    }
  };

  const handleDeletePanel = async () => {
    if (!selectedPanelId || selectedPanelId === "new") return;

    if (panels.length <= 1) {
      toast.error("Você não pode deletar o único painel do servidor. Crie outro antes de deletar este.");
      return;
    }

    if (!confirm(`Tem certeza que deseja deletar o painel "${config.panelName}"? Esta ação não pode ser desfeita.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/config?guildId=${selectedGuildId}&panelId=${selectedPanelId}`, {
        method: "DELETE"
      });

      if (res.ok) {
        toast.success("Painel deletado com sucesso!");
        const remainingPanels = panels.filter(p => p.panelId !== selectedPanelId);
        setPanels(remainingPanels);
        handlePanelChange(remainingPanels[0].panelId, remainingPanels);
      } else {
        toast.error("Erro ao deletar painel.");
      }
    } catch (error) {
      toast.error("Erro ao conectar com a API.");
    }
  };

  const handleResetPanel = () => {
    if (!confirm("Tem certeza que deseja redefinir este painel para as configurações originais? Todos os dados atuais serão perdidos.")) {
      return;
    }
    setConfig({
      ...DEFAULT_CONFIG,
      guildId: selectedGuildId,
      panelId: config.panelId,
      panelName: config.panelName,
    });
    toast.success("Painel redefinido! Não esqueça de salvar.");
  };

  const handleSetPrincipal = async () => {
    if (selectedPanelId === "main") return;

    if (!confirm(`Deseja tornar "${config.panelName}" o painel principal? O painel principal antigo receberá um ID aleatório.`)) {
      return;
    }

    setIsSaving(true);
    try {
      // 1. Find the old main panel and give it a random ID
      const oldMain = panels.find(p => p.panelId === "main");
      if (oldMain) {
        const newId = `panel_${Math.random().toString(36).substr(2, 5)}`;
        await fetch("/api/config", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...oldMain, panelId: newId })
        });
      }

      // 2. Set current panel as main
      const updatedConfig = { ...config, panelId: "main" };
      const res = await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedConfig)
      });

      if (res.ok) {
        toast.success("Este agora é o Painel Principal!");
        fetchPanels(selectedGuildId);
      } else {
        toast.error("Erro ao definir como principal.");
      }
    } catch (error) {
      toast.error("Erro ao conectar com a API.");
    } finally {
      setIsSaving(false);
    }
  };

  const exportJson = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(config, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", `ticket_config_${config.panelId}.json`);
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
    toast.success("Configuração exportada!");
  };

  const importJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        setConfig({ ...json, guildId: selectedGuildId, panelId: selectedPanelId });
        toast.success("Configuração importada com sucesso!");
      } catch (err) {
        toast.error("Erro ao processar arquivo JSON.");
      }
    };
    reader.readAsText(file);
  };

  const addCategory = () => {
    const newCategory = {
      id: Math.random().toString(36).substr(2, 9),
      name: "Nova Categoria",
      description: "Descreva o propósito desta categoria",
      emoji: "🎫",
      roleId: "",
      questions: []
    };
    setConfig({ ...config, categories: [...(config.categories || []), newCategory] });
    toast.success("Categoria adicionada!");
  };

  const removeCategory = (id: string) => {
    setConfig({ ...config, categories: config.categories?.filter(c => c.id !== id) });
    toast.info("Categoria removida.");
  };

  const handleCategoryDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = config.categories?.findIndex(c => c.id === active.id) ?? -1;
      const newIndex = config.categories?.findIndex(c => c.id === over.id) ?? -1;
      if (oldIndex !== -1 && newIndex !== -1) {
        setConfig({ ...config, categories: arrayMove(config.categories!, oldIndex, newIndex) });
      }
    }
  };

  const handleQuestionDragEnd = (categoryIndex: number, event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const questions = config.categories![categoryIndex].questions!;
      const oldIndex = questions.findIndex((_, i) => `q-${categoryIndex}-${i}` === active.id);
      const newIndex = questions.findIndex((_, i) => `q-${categoryIndex}-${i}` === over.id);
      if (oldIndex !== -1 && newIndex !== -1) {
        const newCats = [...config.categories!];
        newCats[categoryIndex].questions = arrayMove(questions, oldIndex, newIndex);
        setConfig({ ...config, categories: newCats });
      }
    }
  };

  const handleOptionDragEnd = (categoryIndex: number, questionIndex: number, event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const options = config.categories![categoryIndex].questions![questionIndex].options!;
      const oldIndex = options.findIndex((_, i) => `opt-${categoryIndex}-${questionIndex}-${i}` === active.id);
      const newIndex = options.findIndex((_, i) => `opt-${categoryIndex}-${questionIndex}-${i}` === over.id);
      if (oldIndex !== -1 && newIndex !== -1) {
        const newCats = [...config.categories!];
        newCats[categoryIndex].questions![questionIndex].options = arrayMove(options, oldIndex, newIndex);
        setConfig({ ...config, categories: newCats });
      }
    }
  };

  if (isLoading) return (
    <div className="min-h-screen bg-[#09090b] flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin" />
    </div>
  );

  if (!isGuildSelected) {
    return (
      <GuildSelection
        guilds={guilds}
        user={user}
        onSelect={handleGuildChange}
        onRefresh={() => fetchGuilds(true, true)}
        isRefreshing={isRefreshingGuilds}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 font-sans selection:bg-indigo-500/30">
      <style dangerouslySetInnerHTML={{
        __html: `
        .discord-markdown h1 { font-size: 1.5rem; font-weight: 700; margin-top: 8px; margin-bottom: 4px; }
        .discord-markdown h2 { font-size: 1.25rem; font-weight: 700; margin-top: 8px; margin-bottom: 4px; }
        .discord-markdown h3 { font-size: 1rem; font-weight: 700; margin-top: 8px; margin-bottom: 4px; }
        .discord-markdown p { margin-bottom: 4px; font-size: 0.9375rem; line-height: 1.45; }
        .discord-markdown ul { list-style-type: disc; margin-left: 20px; margin-bottom: 4px; }
        .discord-markdown ol { list-style-type: decimal; margin-left: 20px; margin-bottom: 4px; }
        .discord-markdown strong { font-weight: 700; }
        .discord-markdown em { font-style: italic; }
        .discord-markdown u { text-decoration: underline; }
        .discord-markdown code { background: #2e2f34; padding: 2px 4px; border-radius: 4px; font-family: monospace; }
        .discord-markdown pre { background: #2e2f34; padding: 8px; border-radius: 4px; margin: 4px 0; overflow-x: auto; }
        .discord-markdown blockquote { border-left: 4px solid #4e5058; padding-left: 8px; margin: 4px 0; color: #b5bac1; }
        .discord-markdown a { color: #00a8fc; text-decoration: none; }
        .discord-markdown a:hover { text-decoration: underline; }
        .discord-markdown .subtext { font-size: 12px; color: #949ba4; line-height: 16px; margin-top: 4px; display: block; }
      `}} />
      {/* Top Navigation */}
      <nav className="sticky top-0 z-50 border-b border-zinc-800/50 bg-zinc-950/70 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto px-2 sm:px-6 h-16 flex items-center justify-between gap-1.5 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsGuildSelected(false)}
              className="text-zinc-500 hover:text-white transition-colors gap-1.5 px-2 sm:px-3 h-9"
              title="Servidores"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Servidores</span>
            </Button>

            <div className="h-6 w-px bg-zinc-800 hidden sm:block" />

            <div className="flex items-center gap-2.5 shrink-0">
              <img
                src="https://i.imgur.com/8yhxfpq.png"
                className="w-8 h-8 rounded-full object-cover aspect-square shrink-0 shadow-sm"
                alt="Shiro Tickets"
              />
              <span className="font-bold text-lg tracking-tight hidden md:inline">Shiro <span className="text-indigo-500">Tickets</span></span>
            </div>
          </div>

          <div className="flex-1 flex justify-center px-1 sm:px-6 min-w-0">
            <div data-tour="panel-select" className="w-full max-w-[125px] sm:max-w-[200px]">
              <Select value={selectedPanelId} onValueChange={handlePanelChange}>
                <SelectTrigger className="w-full bg-zinc-900/50 border-zinc-800 h-9 text-xs sm:text-sm px-2 sm:px-3">
                  <span className="truncate">
                    {panels.find(p => p.panelId === selectedPanelId)?.panelName || (selectedPanelId === "new" ? "Novo Painel" : "Principal")}
                  </span>
                </SelectTrigger>
                <SelectContent position="popper" sideOffset={4} className="bg-zinc-900 border-zinc-800 text-zinc-100 w-[200px]">
                  {panels.map(panel => (
                    <SelectItem key={panel.panelId} value={panel.panelId}>{panel.panelName}</SelectItem>
                  ))}
                  <SelectItem value="new" className="text-indigo-400 font-medium">+ Novo Painel</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <Button variant="ghost" size="sm" onClick={() => setTutorialOpen(true)} className="text-zinc-400 hover:text-white hover:bg-zinc-800/60 h-9 px-3 gap-2 border border-zinc-800/80 hidden sm:flex" title="Tutorial passo a passo">
              <GraduationCap className="w-4 h-4 text-indigo-400" />
              <span>Tutorial</span>
            </Button>
            <div className="hidden md:flex items-center gap-3 mr-4">
              <img src={`https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png`} className="w-8 h-8 rounded-full border border-zinc-800" />
              <div className="flex flex-col items-start">
                <span className="text-xs font-bold leading-none">{user.username}</span>
                <span className="text-[10px] text-zinc-500 uppercase tracking-widest mt-1">Authorized</span>
              </div>
            </div>
            <Button
              data-tour="btn-deploy"
              onClick={handleDeploy}
              disabled={isSending || isSaving}
              variant="outline"
              className="border-indigo-500/30 hover:bg-indigo-500/10 text-indigo-400 h-9 px-2.5 sm:px-4 text-xs sm:text-sm transition-all flex items-center shrink-0"
              title="Enviar painel para o Discord"
            >
              {isSending ? (
                <div className="w-3.5 h-3.5 sm:w-4 sm:h-4 border-2 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin mr-1 sm:mr-2 shrink-0" />
              ) : (
                <Send className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1 sm:mr-2 shrink-0" />
              )}
              <span>Enviar</span>
            </Button>
            <Button
              data-tour="btn-save"
              onClick={handleSave}
              disabled={isSaving || isSending}
              className="bg-indigo-600 hover:bg-indigo-500 text-white h-9 px-2.5 sm:px-4 text-xs sm:text-sm transition-all shadow-lg shadow-indigo-500/20 flex items-center shrink-0"
              title="Salvar configurações"
            >
              {isSaving ? (
                <div className="w-3.5 h-3.5 sm:w-4 sm:h-4 border-2 border-white/20 border-t-white rounded-full animate-spin mr-1 sm:mr-2 shrink-0" />
              ) : (
                <Save className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1 sm:mr-2 shrink-0" />
              )}
              <span>Salvar</span>
            </Button>
            <a href="/api/auth/logout" title="Sair" className="p-1.5 sm:p-2 text-zinc-400 hover:text-red-400 hover:bg-red-400/10 transition-colors rounded-lg shrink-0">
              <LogOut className="w-4 h-4 sm:w-5 sm:h-5" />
            </a>
          </div>
        </div>
      </nav>

      <main className="max-w-[1520px] mx-auto p-4 sm:p-6 w-full space-y-6">
        <div className="space-y-6 min-w-0 w-full">
          <div className="flex flex-col gap-4">
            <div data-tour="format-toggle" className="flex flex-wrap items-center justify-between gap-2.5 bg-zinc-900/40 border border-zinc-800/60 px-4 py-2.5 rounded-xl">
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                <span className="text-xs font-semibold text-zinc-200 whitespace-nowrap">Formato de Envio:</span>
                <span className="text-xs font-medium text-indigo-400 whitespace-nowrap">
                  {config.messageMode === 'v2' ? 'Mensagem V2' : 'Embed Clássico'}
                </span>
                <span className="text-[11px] text-zinc-500 hidden 2xl:inline truncate">• Define qual mensagem é enviada ao canal</span>
              </div>
              <div className="flex items-center gap-1.5 bg-zinc-950/80 p-1 rounded-lg border border-zinc-800/60 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setConfig({ ...config, messageMode: 'embed' });
                    toast.success('Formato ativo: Embed Clássico');
                  }}
                  className={cn(
                    "px-3 py-1 text-xs rounded-md font-medium transition-all flex items-center gap-1.5 cursor-pointer",
                    config.messageMode !== 'v2' ? "bg-zinc-800 text-white shadow-sm" : "text-zinc-400 hover:text-white hover:bg-zinc-800/50"
                  )}
                >
                  <Palette className="w-3.5 h-3.5" /> Embed Clássico
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next: Partial<ITicketConfig> = { ...config, messageMode: 'v2' };
                    if (!next.messageV2 || !next.messageV2.components?.length) {
                      next.messageV2 = embedToV2(next);
                    }
                    setConfig(next);
                    toast.success('Formato ativo: Mensagem V2');
                  }}
                  className={cn(
                    "px-3 py-1 text-xs rounded-md font-medium transition-all flex items-center gap-1.5 cursor-pointer",
                    config.messageMode === 'v2' ? "bg-indigo-600 text-white shadow-sm" : "text-zinc-400 hover:text-white hover:bg-zinc-800/50"
                  )}
                >
                  <Blocks className="w-3.5 h-3.5" /> Mensagem V2
                </button>
              </div>
            </div>

            {/* Tabs & Panel Actions */}
            {(() => {
              const TABS_CONFIG = [
                { id: "embed", label: "Embed", icon: Palette, badge: config.messageMode !== 'v2' ? "Ativo" : null },
                { id: "v2", label: "Mensagem V2", icon: Blocks, badge: config.messageMode === 'v2' ? "Ativo" : null },
                { id: "categories", label: "Categorias", icon: Layout },
                { id: "ticket", label: "Ticket", icon: Ticket },
                { id: "custom-actions", label: "Botões Custom", icon: Bot },
                { id: "settings", label: "Configurações", icon: Settings },
              ];
              const currentTabIndex = TABS_CONFIG.findIndex(t => t.id === activeTab);
              const handlePrevTab = () => {
                if (currentTabIndex > 0) setActiveTab(TABS_CONFIG[currentTabIndex - 1].id);
              };
              const handleNextTab = () => {
                if (currentTabIndex < TABS_CONFIG.length - 1) setActiveTab(TABS_CONFIG[currentTabIndex + 1].id);
              };

              return (
                <div className="flex flex-col gap-3 w-full">
                  {/* Mobile Navigation (< md) */}
                  <div className="flex md:hidden flex-col gap-2.5 w-full">
                    <div className="flex items-center gap-1.5 w-full bg-zinc-900/60 border border-zinc-800/80 p-1 rounded-xl">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handlePrevTab}
                        disabled={currentTabIndex <= 0}
                        className="h-9 w-9 p-0 text-zinc-400 hover:text-white shrink-0 disabled:opacity-20 transition-opacity"
                        title="Aba anterior"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </Button>

                      <Select value={activeTab} onValueChange={setActiveTab}>
                        <SelectTrigger className="flex-1 bg-zinc-950/80 border-zinc-800 h-9 text-xs font-heading">
                          <div className="flex items-center gap-2 truncate">
                            {(() => {
                              const current = TABS_CONFIG[currentTabIndex] || TABS_CONFIG[0];
                              const CurrentIcon = current.icon;
                              return (
                                <>
                                  <CurrentIcon className="w-4 h-4 text-indigo-400 shrink-0" />
                                  <span className="font-semibold text-zinc-200 truncate">{current.label}</span>
                                  {current.badge && (
                                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-semibold uppercase shrink-0">
                                      {current.badge}
                                    </span>
                                  )}
                                  <span className="text-[10px] text-zinc-500 ml-auto shrink-0 mr-1 font-mono">
                                    {currentTabIndex + 1}/{TABS_CONFIG.length}
                                  </span>
                                </>
                              );
                            })()}
                          </div>
                        </SelectTrigger>
                        <SelectContent className="bg-zinc-900 border-zinc-800 text-zinc-100">
                          {TABS_CONFIG.map((tab) => (
                            <SelectItem key={tab.id} value={tab.id}>
                              <div className="flex items-center gap-2 py-0.5">
                                <tab.icon className="w-4 h-4 text-indigo-400 shrink-0" />
                                <span className="font-medium">{tab.label}</span>
                                {tab.badge && (
                                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-semibold uppercase ml-1">
                                    {tab.badge}
                                  </span>
                                )}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleNextTab}
                        disabled={currentTabIndex >= TABS_CONFIG.length - 1}
                        className="h-9 w-9 p-0 text-zinc-400 hover:text-white shrink-0 disabled:opacity-20 transition-opacity"
                        title="Próxima aba"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </Button>
                    </div>

                    {/* Mobile Secondary Actions (Redefinir, Deletar, Exportar, Importar) */}
                    <div className="flex items-center justify-between gap-1.5 w-full flex-wrap">
                      {selectedPanelId !== "new" && (
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleResetPanel}
                            className="text-zinc-500 hover:text-amber-400 hover:bg-amber-400/10 h-8 px-2 text-xs"
                            title="Redefinir este painel para o padrão"
                          >
                            <RotateCcw className="w-3.5 h-3.5 mr-1" /> Redefinir
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleDeletePanel}
                            className="text-zinc-500 hover:text-red-400 hover:bg-red-400/10 h-8 px-2 text-xs"
                            title="Deletar este painel"
                          >
                            <Trash2 className="w-3.5 h-3.5 mr-1" /> Deletar
                          </Button>
                        </div>
                      )}
                      <div className="flex items-center gap-1.5 ml-auto">
                        <Button variant="outline" size="sm" onClick={exportJson} className="bg-zinc-900/50 border-zinc-800 h-8 px-2.5 text-xs">
                          <Download className="w-3.5 h-3.5 mr-1.5" /> Exportar
                        </Button>
                        <div className="relative shrink-0">
                          <input type="file" accept=".json" onChange={importJson} className="absolute inset-0 opacity-0 cursor-pointer" />
                          <Button variant="outline" size="sm" className="bg-zinc-900/50 border-zinc-800 h-8 px-2.5 text-xs">
                            <Upload className="w-3.5 h-3.5 mr-1.5" /> Importar
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Desktop Navigation (>= md) */}
                  <div className="hidden md:flex flex-wrap lg:flex-nowrap items-center justify-between gap-3 w-full">
                    <Tabs value={activeTab} onValueChange={setActiveTab} className="bg-zinc-900/50 border border-zinc-800 p-1 rounded-xl shrink-0 w-fit">
                      <TabsList className="bg-transparent border-none gap-0.5 h-9 p-0 flex">
                        <TabsTrigger value="embed" className="data-[state=active]:bg-zinc-800 data-[state=active]:text-white h-9 px-3 font-heading text-xs sm:text-sm whitespace-nowrap cursor-pointer hover:bg-zinc-800/60 hover:text-white transition-all">
                          <Palette className="w-3.5 h-3.5 mr-1.5" /> Embed
                          {config.messageMode !== 'v2' && (
                            <span className="ml-1.5 text-[9px] px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-semibold uppercase tracking-wider">
                              Ativo
                            </span>
                          )}
                        </TabsTrigger>
                        <TabsTrigger value="v2" className="data-[state=active]:bg-zinc-800 data-[state=active]:text-white h-9 px-3 font-heading text-xs sm:text-sm whitespace-nowrap cursor-pointer hover:bg-zinc-800/60 hover:text-white transition-all">
                          <Blocks className="w-3.5 h-3.5 mr-1.5" /> Mensagem V2
                          {config.messageMode === 'v2' && (
                            <span className="ml-1.5 text-[9px] px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-semibold uppercase tracking-wider">
                              Ativo
                            </span>
                          )}
                        </TabsTrigger>
                        <TabsTrigger value="categories" className="data-[state=active]:bg-zinc-800 data-[state=active]:text-white h-9 px-3 font-heading text-xs sm:text-sm whitespace-nowrap cursor-pointer hover:bg-zinc-800/60 hover:text-white transition-all">
                          <Layout className="w-3.5 h-3.5 mr-1.5" /> Categorias
                        </TabsTrigger>
                        <TabsTrigger value="ticket" className="data-[state=active]:bg-zinc-800 data-[state=active]:text-white h-9 px-3 font-heading text-xs sm:text-sm whitespace-nowrap cursor-pointer hover:bg-zinc-800/60 hover:text-white transition-all">
                          <Ticket className="w-3.5 h-3.5 mr-1.5" /> Ticket
                        </TabsTrigger>
                        <TabsTrigger value="custom-actions" className="data-[state=active]:bg-zinc-800 data-[state=active]:text-white h-9 px-3 font-heading text-xs sm:text-sm whitespace-nowrap cursor-pointer hover:bg-zinc-800/60 hover:text-white transition-all">
                          <Bot className="w-3.5 h-3.5 mr-1.5" /> Botões Custom
                        </TabsTrigger>
                        <TabsTrigger value="settings" className="data-[state=active]:bg-zinc-800 data-[state=active]:text-white h-9 px-3 font-heading text-xs sm:text-sm whitespace-nowrap cursor-pointer hover:bg-zinc-800/60 hover:text-white transition-all">
                          <Settings className="w-3.5 h-3.5 mr-1.5" /> Configurações
                        </TabsTrigger>
                      </TabsList>
                    </Tabs>

                    <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                      {selectedPanelId !== "new" && (
                        <div className="flex items-center gap-1 shrink-0">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleResetPanel}
                            className="text-zinc-500 hover:text-amber-400 hover:bg-amber-400/10 h-8 px-2 text-xs whitespace-nowrap"
                            title="Redefinir este painel para o padrão"
                          >
                            <RotateCcw className="w-3.5 h-3.5 mr-1" /> Redefinir
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleDeletePanel}
                            className="text-zinc-500 hover:text-red-400 hover:bg-red-400/10 h-8 px-2 text-xs whitespace-nowrap"
                            title="Deletar este painel"
                          >
                            <Trash2 className="w-3.5 h-3.5 mr-1" /> Deletar
                          </Button>
                        </div>
                      )}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button variant="outline" size="sm" onClick={exportJson} className="bg-zinc-900/50 border-zinc-800 h-8 px-2.5 text-xs whitespace-nowrap">
                          <Download className="w-3.5 h-3.5 mr-1.5" /> Exportar
                        </Button>
                        <div className="relative shrink-0">
                          <input type="file" accept=".json" onChange={importJson} className="absolute inset-0 opacity-0 cursor-pointer" />
                          <Button variant="outline" size="sm" className="bg-zinc-900/50 border-zinc-800 h-8 px-2.5 text-xs whitespace-nowrap">
                            <Upload className="w-3.5 h-3.5 mr-1.5" /> Importar
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>

          <AnimatePresence mode="wait">
            {activeTab === "embed" && (
              <motion.div key="embed" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_540px] 2xl:grid-cols-[minmax(0,1fr)_580px] gap-6 xl:gap-8 items-start">
                <Card data-tour="embed-card" className="bg-zinc-900/40 border-zinc-800/50 backdrop-blur-sm shadow-xl min-w-0 max-w-[820px]">
                  <CardHeader>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                      <div>
                        <CardTitle className="text-xl font-heading">Design do Embed</CardTitle>
                        <CardDescription>Personalize a aparência da mensagem inicial do seu bot.</CardDescription>
                      </div>
                      {config.messageMode !== "v2" ? (
                        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-medium shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Ativo para Envio
                        </div>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setConfig({ ...config, messageMode: "embed" });
                            toast.success("Embed Clássico definido como formato de envio!");
                          }}
                          className="border-indigo-500/30 text-indigo-400 hover:bg-indigo-500/10 shrink-0"
                        >
                          Ativar Embed para Envio
                        </Button>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-8">
                    <div className="space-y-4">
                      <Label className="text-xs uppercase tracking-wider text-indigo-500 font-bold">Autor do Embed</Label>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label className="text-[10px] text-zinc-500 font-bold uppercase ml-1">Nome do Autor</Label>
                          <Input value={config.embedAuthorName} maxLength={256} onChange={e => setConfig({ ...config, embedAuthorName: e.target.value })} className="bg-zinc-950/50 border-zinc-800" placeholder="Ex: Shiro Support" />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-[10px] text-zinc-500 font-bold uppercase ml-1">URL do Ícone do Autor</Label>
                          <Input value={config.embedAuthorIcon} maxLength={2048} onChange={e => setConfig({ ...config, embedAuthorIcon: e.target.value })} className="bg-zinc-950/50 border-zinc-800" placeholder="https://..." />
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-zinc-800/50 pt-6 space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <Label className="text-xs uppercase tracking-wider text-zinc-500 font-bold">Título do Painel</Label>
                          <Input value={config.embedTitle} maxLength={256} onChange={e => setConfig({ ...config, embedTitle: e.target.value })} className="bg-zinc-950/50 border-zinc-800" placeholder="Ex: Central de Atendimento" />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-xs uppercase tracking-wider text-zinc-500 font-bold">Cor de Destaque</Label>
                          <div className="flex gap-3">
                            <input type="color" value={config.embedColor} onChange={e => setConfig({ ...config, embedColor: e.target.value })} className="w-10 h-10 rounded-lg bg-transparent border-none cursor-pointer" />
                            <Input value={config.embedColor} onChange={e => setConfig({ ...config, embedColor: e.target.value })} className="bg-zinc-950/50 border-zinc-800 font-mono flex-1" placeholder="#5865f2" />
                          </div>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs uppercase tracking-wider text-zinc-500 font-bold">Mensagem de Boas-vindas</Label>
                        <Textarea value={config.embedDescription} maxLength={4096} onChange={e => setConfig({ ...config, embedDescription: e.target.value })} className="bg-zinc-950/50 border-zinc-800 min-h-[120px] resize-none" placeholder="Digite as instruções..." />
                      </div>
                    </div>

                    <div className="border-t border-zinc-800/50 pt-6 space-y-4">
                      <Label className="text-xs uppercase tracking-wider text-indigo-500 font-bold">Imagens e Mídia</Label>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label className="text-[10px] text-zinc-500 font-bold uppercase ml-1">Thumbnail (Canto)</Label>
                          <Input value={config.embedThumbnail} maxLength={2048} onChange={e => setConfig({ ...config, embedThumbnail: e.target.value })} className="bg-zinc-950/50 border-zinc-800" placeholder="https://..." />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-[10px] text-zinc-500 font-bold uppercase ml-1">Imagem Principal</Label>
                          <Input value={config.embedImage} maxLength={2048} onChange={e => setConfig({ ...config, embedImage: e.target.value })} className="bg-zinc-950/50 border-zinc-800" placeholder="https://..." />
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Bloco Unificado: Prévia do Embed */}
                <div data-tour="preview" className="min-w-0 space-y-4 xl:sticky xl:top-20">
                  <div className="flex items-center gap-2 mb-2 ml-1">
                    <Eye className="w-4 h-4 text-zinc-500" />
                    <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest">
                      Prévia do Embed
                    </span>
                  </div>

                  <div className="bg-[#2b2d31] rounded-xl overflow-hidden shadow-2xl border border-black/30 font-sans">
                    <div className="p-5 flex gap-3.5">
                      <img
                        src="https://i.imgur.com/8yhxfpq.png"
                        alt="Shiro Tickets"
                        className="w-10 h-10 rounded-full shrink-0 shadow object-cover border border-zinc-800/80"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1.5">
                          <span className="font-bold text-white text-[15px]">Shiro Tickets</span>
                          <span className="bg-[#5865f2] text-[10px] text-white px-1.5 py-0.5 rounded-sm font-bold tracking-wide">BOT</span>
                          <span className="text-xs text-zinc-400">Hoje às 12:00</span>
                        </div>

                        <div className="border-l-4 rounded-sm bg-[#1e1f22] p-4 sm:p-5 space-y-3.5 break-words shadow-inner" style={{ borderColor: config.embedColor }}>
                          {config.embedAuthorName && (
                            <div className="flex items-center gap-2.5">
                              {config.embedAuthorIcon && <img src={config.embedAuthorIcon} className="w-5 h-5 rounded-full object-cover" />}
                              <span className="text-xs font-semibold text-white truncate">{config.embedAuthorName}</span>
                            </div>
                          )}

                          <div className="space-y-1.5">
                            <h4 className="text-base font-bold text-white break-words leading-snug">{config.embedTitle}</h4>
                            <div className="text-sm text-zinc-200 discord-markdown break-words leading-relaxed">
                              <ReactMarkdown
                                remarkPlugins={[remarkGfm, remarkBreaks]}
                                components={{
                                  p: ({ children }) => {
                                    const isSubtext = React.Children.toArray(children).some(child =>
                                      typeof child === "string" && child.startsWith("-#")
                                    );

                                    if (isSubtext) {
                                      return (
                                        <span className="subtext text-xs text-zinc-400">
                                          {React.Children.map(children, child =>
                                            typeof child === "string" ? child.replace("-#", "") : child
                                          )}
                                        </span>
                                      );
                                    }
                                    return <p className="mb-1">{children}</p>;
                                  }
                                }}
                              >
                                {config.embedDescription || ""}
                              </ReactMarkdown>
                            </div>
                          </div>
                          {config.embedImage && <img src={config.embedImage} className="rounded-lg mt-2.5 w-full max-h-[340px] object-cover" />}
                          {(config.embedFooterText || config.embedFooterIcon || config.embedTimestamp) && (
                            <div className="flex items-center gap-2 pt-1 border-t border-zinc-800/40">
                              {config.embedFooterIcon && <img src={config.embedFooterIcon} className="w-4 h-4 rounded-full object-cover" />}
                              <span className="text-xs text-zinc-400">
                                {config.embedFooterText} {config.embedTimestamp && (config.embedFooterText ? "‬ " : "") + "Hoje às 12:00"}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="flex flex-col gap-2 mt-2">
                          {config.componentType === "select" ? (
                            <div className="bg-[#1e1f22] border border-zinc-700/60 rounded-md p-3 flex items-center justify-between text-zinc-300 text-sm">
                              <span>Selecione uma categoria...</span>
                              <ChevronRight className="w-4 h-4 rotate-90 text-zinc-400" />
                            </div>
                          ) : (
                            <div className="flex flex-wrap gap-2.5">
                              {config.categories?.map(cat => (
                                <div key={cat.id} className="bg-[#4e5058] hover:bg-[#6d6f78] text-white px-4 py-2 rounded-md text-sm font-medium flex items-center gap-2 cursor-pointer transition-colors shadow-sm">
                                  {cat.emoji?.includes("<") ? <img src={'https://cdn.discordapp.com/emojis/' + cat.emoji.match(/\d+/)?.[0] + '.png'} className="w-4 h-4 object-contain" /> : <span className="text-base">{cat.emoji}</span>}
                                  <span>{cat.name}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  <Card className="bg-zinc-900/40 border-zinc-800/50 backdrop-blur-sm">
                    <CardHeader className="py-3 px-4">
                      <CardTitle className="text-xs font-bold text-zinc-300 flex items-center gap-2">
                        <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" /> Dicas de Segurança
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="text-[11px] text-zinc-500 space-y-1.5 px-4 pb-3 pt-0">
                      <p>• Suas credenciais são processadas de forma segura e nunca expostas no frontend.</p>
                      <p>• Certifique-se de que o bot tem permissões de "Enviar Mensagens" e "Ver Canais" no canal escolhido.</p>
                      <p>• O ID do Painel é usado internamente para diferenciar as configurações.</p>
                    </CardContent>
                  </Card>
                </div>
              </motion.div>
            )}

            
            {activeTab === "v2" && (
              <motion.div key="v2" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="space-y-6">
                <Card className="bg-zinc-900/40 border-zinc-800/50 backdrop-blur-sm shadow-xl">
                  <CardHeader>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                      <div>
                        <CardTitle className="text-xl font-heading flex items-center gap-2">
                          <Blocks className="w-5 h-5 text-indigo-400" />
                          Builder de Mensagens (Components V2)
                        </CardTitle>
                        <CardDescription>Monte o painel com containers, seções, galerias de imagens e botões modernos do Discord.</CardDescription>
                      </div>
                      {config.messageMode !== "v2" ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const next: Partial<ITicketConfig> = { ...config, messageMode: "v2" };
                            if (!next.messageV2 || !next.messageV2.components?.length) {
                              next.messageV2 = embedToV2(next);
                            }
                            setConfig(next);
                            toast.success("Mensagem V2 definida como formato de envio!");
                          }}
                          className="border-indigo-500/30 text-indigo-400 hover:bg-indigo-500/10 shrink-0"
                        >
                          Ativar V2 para Envio
                        </Button>
                      ) : (
                        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-medium shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Ativo para Envio
                        </div>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <TicketMessageBuilder
                      panel={config}
                      value={(config.messageV2) || { components: [] }}
                      onChange={(msg) => setConfig({ ...config, messageV2: msg })}
                      channels={serverChannels}
                      roles={serverRoles}
                    />
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {activeTab === "categories" && (
              <motion.div key="categories" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="space-y-6">
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h3 className="text-xl font-bold">Categorias do Painel</h3>
                    <p className="text-sm text-zinc-500">Configure os motivos para abertura de tickets.</p>
                  </div>
                  <Button data-tour="btn-add-category" onClick={addCategory} className="bg-indigo-600 hover:bg-indigo-500 h-9">
                    <Plus className="w-4 h-4 mr-2" /> Nova Categoria
                  </Button>
                </div>

                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleCategoryDragEnd}>
                  <SortableContext items={config.categories?.map(c => c.id) || []} strategy={verticalListSortingStrategy}>
                    <div className="grid grid-cols-1 gap-4">
                      {config.categories?.map((cat, index) => (
                        <SortableItem key={cat.id} id={cat.id} handle={true}>
                          <CategoryCard
                            cat={cat} index={index} config={config} setConfig={setConfig}
                            removeCategory={removeCategory} handleQuestionDragEnd={handleQuestionDragEnd}
                            handleOptionDragEnd={handleOptionDragEnd} sensors={sensors}
                            emojis={emojis} emojiSearch={emojiSearch} setEmojiSearch={setEmojiSearch}
                            filteredServerEmojis={emojis.filter(e => e.name.toLowerCase().includes(emojiSearch.toLowerCase()))}
                            filteredCommonEmojis={COMMON_EMOJIS.filter(e => e.includes(emojiSearch))}
                            serverRoles={serverRoles}
                            serverCategories={serverCategories}
                          />
                        </SortableItem>
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>
              </motion.div>
            )}

            {activeTab === "custom-actions" && (
              <motion.div key="custom-actions" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="space-y-6">
                <Card className="bg-zinc-900/40 border-zinc-800/50 backdrop-blur-sm shadow-xl">
                  <CardHeader>
                    <CardTitle className="text-xl font-heading">Ações de Botões Customizados</CardTitle>
                    <CardDescription>Mapeie os Custom IDs criados no campo Action Row do <a href="https://kazami.xyz/webhook" className="text-indigo-400 hover:text-indigo-300 transition-colors">Kazami Webhook</a> para funções específicas do bot.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="flex justify-end">
                      <Button
                        onClick={() => {
                          setConfig({
                            ...config,
                            customActions: [
                              ...(config.customActions || []),
                              { customId: "", action: "ticket" }
                            ]
                          });
                        }}
                        className="bg-indigo-600 hover:bg-indigo-500 h-9"
                      >
                        <Plus className="w-4 h-4 mr-2" /> Novo Mapeamento
                      </Button>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                      {config.customActions?.map((action, actionIndex) => (
                        <div key={actionIndex} className="p-4 bg-zinc-950/30 rounded-xl border border-zinc-800/80 space-y-4 relative group/action">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="absolute top-2 right-2 h-7 w-7 text-zinc-600 hover:text-red-400 opacity-0 group-hover/action:opacity-100 transition-opacity"
                            onClick={() => {
                              const newActions = [...(config.customActions || [])];
                              newActions.splice(actionIndex, 1);
                              setConfig({ ...config, customActions: newActions });
                            }}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                              <Label className="text-[10px] gap-0.5 font-bold text-zinc-500 uppercase ml-1 tracking-widest">
                                Custom ID: 
                                <a href="https://kazami.xyz/webhook"
                                  className="text-indigo-400 hover:text-indigo-300 transition-colors">
                                  <span className="font-mono">(Kazami Webhook)</span>
                                </a>
                              </Label>
                              <Input
                                value={action.customId}
                                maxLength={100}
                                onChange={e => {
                                  const newActions = [...(config.customActions || [])];
                                  newActions[actionIndex].customId = e.target.value;
                                  setConfig({ ...config, customActions: newActions });
                                }}
                                className="bg-zinc-900/50 border-zinc-800 h-10 font-mono"
                                placeholder="Ex: btn-suporte-vip"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-[10px] font-bold text-zinc-500 uppercase ml-1 tracking-widest">Ação do Bot</Label>
                              <Select
                                value={action.action}
                                onValueChange={v => {
                                  const newActions = [...(config.customActions || [])];
                                  newActions[actionIndex].action = v as any;
                                  setConfig({ ...config, customActions: newActions });
                                }}
                              >
                                <SelectTrigger className="bg-zinc-900/50 border-zinc-800 h-10">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="bg-zinc-900 border-zinc-800 text-zinc-100">
                                  <SelectItem value="ticket">Abrir Ticket</SelectItem>
                                  <SelectItem value="role">Dar/Remover Cargo</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </div>

                          {action.action === "ticket" && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-zinc-800/20">
                              <div className="space-y-1.5">
                                <Label className="text-[10px] font-bold text-zinc-500 uppercase ml-1 tracking-widest">Painel de Ticket</Label>
                                <Select
                                  value={action.panelId || ""}
                                  onValueChange={v => {
                                    const newActions = [...(config.customActions || [])];
                                    newActions[actionIndex].panelId = v;
                                    // Reset category if panel changes
                                    newActions[actionIndex].categoryId = undefined;
                                    setConfig({ ...config, customActions: newActions });
                                  }}
                                >
                                  <SelectTrigger className="bg-zinc-900/50 border-zinc-800 h-10">
                                    <SelectValue placeholder="Selecione o painel" />
                                  </SelectTrigger>
                                  <SelectContent className="bg-zinc-900 border-zinc-800 text-zinc-100">
                                    {panels.map(p => (
                                      <SelectItem key={p.panelId} value={p.panelId}>{p.panelName}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                              <div className="space-y-1.5">
                                <Label className="text-[10px] font-bold text-zinc-500 uppercase ml-1 tracking-widest">Categoria do Ticket</Label>
                                <Select
                                  value={action.categoryId || ""}
                                  disabled={!action.panelId}
                                  onValueChange={v => {
                                    const newActions = [...(config.customActions || [])];
                                    newActions[actionIndex].categoryId = v;
                                    setConfig({ ...config, customActions: newActions });
                                  }}
                                >
                                  <SelectTrigger className="bg-zinc-900/50 border-zinc-800 h-10">
                                    <SelectValue placeholder="Selecione a categoria" />
                                  </SelectTrigger>
                                  <SelectContent className="bg-zinc-900 border-zinc-800 text-zinc-100">
                                    {panels.find(p => p.panelId === action.panelId)?.categories.map(cat => (
                                      <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                            </div>
                          )}

                          {action.action === "role" && (
                            <div className="space-y-1.5 pt-2 border-t border-zinc-800/20">
                              <Label className="text-[10px] font-bold text-zinc-500 uppercase ml-1 tracking-widest">Cargo para Gerenciar</Label>
                              <HybridSelect
                                value={action.roleId || ""}
                                onChange={(v: string) => {
                                  const newActions = [...(config.customActions || [])];
                                  newActions[actionIndex].roleId = v;
                                  setConfig({ ...config, customActions: newActions });
                                }}
                                options={serverRoles}
                                placeholder="Selecione o cargo..."
                                type="role"
                                icon={ShieldCheck}
                                multiple={true}
                              />
                            </div>
                          )}
                        </div>
                      ))}

                      {(!config.customActions || config.customActions.length === 0) && (
                        <div className="py-12 text-center bg-zinc-950/20 rounded-2xl border border-dashed border-zinc-800">
                          <Bot className="w-10 h-10 text-zinc-700 mx-auto mb-3" />
                          <p className="text-sm text-zinc-500">Nenhum mapeamento customizado criado.</p>
                          <p className="text-[10px] text-zinc-600 mt-1 uppercase tracking-widest">Clique em "Novo Mapeamento" para começar</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {activeTab === "ticket" && (
              <motion.div key="ticket" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_540px] 2xl:grid-cols-[minmax(0,1fr)_580px] gap-6 xl:gap-8 items-start">
                <div className="min-w-0 max-w-[820px]">
                  <TicketAppearanceTab config={config} setConfig={setConfig} serverCategories={serverCategories} />
                </div>
                <div className="xl:sticky xl:top-20 min-w-0">
                  <TicketWelcomePreview config={config} user={user} serverRoles={serverRoles} />
                </div>
              </motion.div>
            )}

            {activeTab === "settings" && (
              <motion.div key="settings" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="space-y-6">
                <Card className="bg-zinc-900/40 border-zinc-800/50 backdrop-blur-sm shadow-xl">
                  <CardHeader>
                    <CardTitle className="text-xl font-heading">Configurações do Sistema</CardTitle>
                    <CardDescription>Canais, IDs e permissões de acesso.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div data-tour="settings-type" className="space-y-2">
                        <Label className="text-xs uppercase tracking-wider text-zinc-500 font-bold">Tipo de Componente (Botão ou Select)</Label>
                        <Select value={config.componentType} onValueChange={v => setConfig({ ...config, componentType: v as any })}>
                          <SelectTrigger className="bg-zinc-950/50 border-zinc-800 h-10">
                            <SelectValue placeholder="Selecione o tipo" />
                          </SelectTrigger>
                          <SelectContent className="bg-zinc-900 border-zinc-800 text-zinc-100">
                            <SelectItem value="button">Botões (Buttons)</SelectItem>
                            <SelectItem value="select">Menu de Seleção (Select Menu)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs uppercase tracking-wider text-zinc-500 font-bold">ID do Painel (Máx 50)</Label>
                        <Input value={config.panelId} maxLength={50} onChange={e => setConfig({ ...config, panelId: e.target.value.toLowerCase().replace(/\s+/g, "_").slice(0, 50) })} className="bg-zinc-950/50 border-zinc-800 font-mono" placeholder="Ex: suporte_geral" />
                      </div>
                    </div>

                    <div data-tour="settings-channels" className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-zinc-800/50">
                      <div className="space-y-2">
                        <Label className="text-xs uppercase tracking-wider text-zinc-500 font-bold">Nome do Painel (Dashboard)</Label>
                        <Input value={config.panelName} maxLength={100} onChange={e => setConfig({ ...config, panelName: e.target.value })} className="bg-zinc-950/50 border-zinc-800" placeholder="Ex: Suporte Geral" />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs uppercase tracking-wider text-zinc-500 font-bold">Canal do Painel</Label>
                        <HybridSelect
                          value={config.channelId || ""}
                          onChange={(v: string) => setConfig({ ...config, channelId: v })}
                          options={textChannels}
                          placeholder="Selecione o canal do embed..."
                          type="channel"
                          icon={Hash}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs uppercase tracking-wider text-zinc-500 font-bold">Canal de Transcripts</Label>
                        <HybridSelect
                          value={config.transcriptChannelId || ""}
                          onChange={(v: string) => setConfig({ ...config, transcriptChannelId: v })}
                          options={textChannels}
                          placeholder="Selecione o canal de logs..."
                          type="channel"
                          icon={Hash}
                        />
                      </div>
                    </div>

                    <div className="space-y-4 pt-4 border-t border-zinc-800/50">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-indigo-500" />
                        <Label className="text-xs uppercase tracking-wider text-indigo-500 font-bold">Permissões do Ticket</Label>
                      </div>
                      <div className="bg-zinc-950/30 p-4 rounded-xl border border-zinc-800/50">
                        <div className="flex items-center justify-between">
                          <div className="space-y-1">
                            <Label className="text-sm font-semibold text-zinc-200">Adicionar Membros</Label>
                            <p className="text-[11px] text-zinc-500">
                              Permite que o dono do ticket adicione outros membros. A equipe de suporte sempre pode adicionar.
                            </p>
                          </div>
                          <button
                            onClick={() => setConfig({ ...config, allowMemberAdd: config.allowMemberAdd === false ? true : false })}
                            className={cn(
                              "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
                              config.allowMemberAdd !== false ? "bg-indigo-600" : "bg-zinc-700"
                            )}
                            title={config.allowMemberAdd !== false ? "Clique para desativar" : "Clique para ativar"}
                          >
                            <span
                              className={cn(
                                "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out",
                                config.allowMemberAdd !== false ? "translate-x-5" : "translate-x-0"
                              )}
                            />
                          </button>
                        </div>
                      </div>
                    </div>

                    <div data-tour="settings-staff" className="space-y-4 pt-4 border-t border-zinc-800/50">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-indigo-500" />
                        <Label className="text-xs uppercase tracking-wider text-indigo-500 font-bold">Controle de Acesso</Label>
                      </div>
                      <div className="space-y-4 bg-zinc-950/30 p-4 rounded-xl border border-zinc-800/50">
                        {selectedPanelId !== "main" && (
                          <div className="pb-4 mb-4 border-b border-zinc-800/50">
                            <Button
                              variant="outline"
                              onClick={handleSetPrincipal}
                              disabled={isSaving}
                              className="w-full bg-indigo-500/10 border-indigo-500/30 text-indigo-400 hover:bg-indigo-500 hover:text-white transition-all gap-2"
                            >
                              <Star className={cn("w-4 h-4", isSaving && "animate-pulse")} />
                              Tornar este o Painel Principal
                            </Button>
                            <p className="text-[10px] text-zinc-500 mt-2 italic text-center">
                              * Isso mudará o ID deste painel para "main". O principal atual receberá um novo ID.
                            </p>
                          </div>
                        )}
                        <div className="space-y-2">
                          <Label className="text-[10px] text-zinc-500 font-bold uppercase ml-1">IDs dos Administradores (Dashboard)</Label>
                          <HybridSelect
                            value={config.adminIds || []}
                            onChange={(v: string) => setConfig({ ...config, adminIds: v ? v.split(",").map(s => s.trim()).filter(Boolean) : [] })}
                            options={serverRoles}
                            placeholder="Selecione os administradores..."
                            type="role"
                            icon={ShieldCheck}
                            multiple={true}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-[10px] text-zinc-500 font-bold uppercase ml-1">IDs Autorizados (View-Only)</Label>
                          <HybridSelect
                            value={config.allowedIds || []}
                            onChange={(v: string) => setConfig({ ...config, allowedIds: v ? v.split(",").map(s => s.trim()).filter(Boolean) : [] })}
                            options={serverRoles}
                            placeholder="Selecione os cargos autorizados..."
                            type="role"
                            icon={ShieldCheck}
                            multiple={true}
                          />
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
      <Tutorial
        open={tutorialOpen}
        steps={TICKET_TUTORIAL_STEPS}
        onClose={(completed) => {
          setTutorialOpen(false);
          if (completed) {
            try { localStorage.setItem("shiro_ticket_tutorial_seen", "true"); } catch {}
          }
        }}
        onStep={(s) => {
          if (s.tab) setActiveTab(s.tab);
        }}
      />
    </div>
  );
}
