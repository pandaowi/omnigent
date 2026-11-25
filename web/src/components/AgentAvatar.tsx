import { useState } from "react";
import {
  BotIcon,
  BrainCircuitIcon,
  Code2Icon,
  CompassIcon,
  CpuIcon,
  LayersIcon,
  RocketIcon,
  ShieldCheckIcon,
  SparklesIcon,
  TerminalIcon,
  UsersIcon,
  VideoIcon,
  WrenchIcon,
} from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export const AGENT_ANIMAL_AVATARS = [
  { id: "monkey", label: "Monkey", emoji: "🐵" },
  { id: "fox", label: "Fox", emoji: "🦊" },
  { id: "lion", label: "Lion", emoji: "🦁" },
  { id: "panda", label: "Panda", emoji: "🐼" },
  { id: "koala", label: "Koala", emoji: "🐨" },
  { id: "tiger", label: "Tiger", emoji: "🐯" },
  { id: "frog", label: "Frog", emoji: "🐸" },
  { id: "owl", label: "Owl", emoji: "🦉" },
  { id: "octopus", label: "Octopus", emoji: "🐙" },
  { id: "unicorn", label: "Unicorn", emoji: "🦄" },
  { id: "bee", label: "Bee", emoji: "🐝" },
  { id: "penguin", label: "Penguin", emoji: "🐧" },
  { id: "wolf", label: "Wolf", emoji: "🐺" },
  { id: "eagle", label: "Eagle", emoji: "🦅" },
  { id: "shark", label: "Shark", emoji: "🦈" },
  { id: "dragon", label: "Dragon", emoji: "🐉" },
  { id: "cat", label: "Cat", emoji: "🐱" },
  { id: "dog", label: "Dog", emoji: "🐶" },
  { id: "bear", label: "Bear", emoji: "🐻" },
  { id: "rabbit", label: "Rabbit", emoji: "🐰" },
] as const;

export const AGENT_AVATAR_OPTIONS = [
  { id: "bot", label: "Bot", icon: BotIcon },
  { id: "users", label: "Squad", icon: UsersIcon },
  { id: "sparkles", label: "Sparkles", icon: SparklesIcon },
  { id: "cpu", label: "Compute", icon: CpuIcon },
  { id: "brain", label: "Brain", icon: BrainCircuitIcon },
  { id: "code", label: "Code", icon: Code2Icon },
  { id: "terminal", label: "Terminal", icon: TerminalIcon },
  { id: "shield", label: "Security", icon: ShieldCheckIcon },
  { id: "rocket", label: "Rocket", icon: RocketIcon },
  { id: "compass", label: "Compass", icon: CompassIcon },
  { id: "layers", label: "Layers", icon: LayersIcon },
  { id: "video", label: "Video", icon: VideoIcon },
  { id: "wrench", label: "Tools", icon: WrenchIcon },
] as const;

export function AgentAvatar({
  avatar,
  isTeam = false,
  className,
}: {
  avatar?: string | null;
  isTeam?: boolean;
  className?: string;
}) {
  const animal = avatar ? AGENT_ANIMAL_AVATARS.find((a) => a.id === avatar) : undefined;
  if (animal) {
    return (
      <span
        role="img"
        aria-label={animal.label}
        className={cn(
          "inline-flex items-center justify-center leading-none select-none",
          className,
        )}
      >
        {animal.emoji}
      </span>
    );
  }
  const matched = avatar ? AGENT_AVATAR_OPTIONS.find((a) => a.id === avatar) : undefined;
  const Icon = matched?.icon ?? (isTeam ? UsersIcon : BotIcon);
  return <Icon className={cn("size-4 shrink-0", className)} aria-hidden />;
}

export function AvatarPickerButton({
  value,
  onChange,
  isTeam = false,
  disabled = false,
  size = "md",
}: {
  value?: string | null;
  onChange: (next: string) => void;
  isTeam?: boolean;
  disabled?: boolean;
  size?: "sm" | "md";
}) {
  const [open, setOpen] = useState(false);
  const defaultId = isTeam ? "users" : "bot";
  const current = value || defaultId;
  const isAnimal = AGENT_ANIMAL_AVATARS.some((a) => a.id === current);

  return (
    <Popover open={open && !disabled} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          aria-label="Change avatar"
          title="Change avatar"
          className={cn(
            "flex items-center justify-center rounded-full border border-border bg-muted/60 text-foreground hover:bg-muted transition-colors cursor-pointer disabled:opacity-50",
            size === "sm" ? "size-8" : "size-11",
          )}
        >
          <AgentAvatar
            avatar={current}
            isTeam={isTeam}
            className={
              isAnimal
                ? size === "sm"
                  ? "text-base"
                  : "text-xl"
                : size === "sm"
                  ? "size-4"
                  : "size-5"
            }
          />
        </button>
      </PopoverTrigger>
      {open && !disabled && (
        <PopoverContent
          align="start"
          sideOffset={8}
          collisionPadding={16}
          aria-label="Choose agent avatar"
          className="w-72 max-w-[calc(100vw-2rem)] rounded-[10px] border border-border bg-card p-3 shadow-xl"
        >
          <div className="mb-2 flex items-center justify-between px-0.5">
            <span className="text-[11px] font-medium text-muted-foreground">
              Characters &amp; Icons
            </span>
            {value && (
              <button
                type="button"
                onClick={() => {
                  onChange("");
                  setOpen(false);
                }}
                className="text-[11px] text-muted-foreground hover:text-foreground cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>

          <div className="space-y-2.5 max-h-64 overflow-y-auto pr-0.5">
            <div>
              <div className="px-0.5 mb-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground/80">
                Animals
              </div>
              <div className="grid grid-cols-5 gap-1">
                {AGENT_ANIMAL_AVATARS.map((opt) => {
                  const active = current === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      title={opt.label}
                      aria-label={opt.label}
                      onClick={() => {
                        onChange(opt.id);
                        setOpen(false);
                      }}
                      className={cn(
                        "flex size-10 items-center justify-center rounded-md border text-lg transition-colors cursor-pointer",
                        active
                          ? "border-foreground bg-muted"
                          : "border-transparent hover:bg-muted/60",
                      )}
                    >
                      {opt.emoji}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-border pt-2">
              <div className="px-0.5 mb-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground/80">
                Icons
              </div>
              <div className="grid grid-cols-5 gap-1">
                {AGENT_AVATAR_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = current === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      title={opt.label}
                      aria-label={opt.label}
                      onClick={() => {
                        onChange(opt.id);
                        setOpen(false);
                      }}
                      className={cn(
                        "flex size-10 items-center justify-center rounded-md border transition-colors cursor-pointer",
                        active
                          ? "border-foreground bg-muted text-foreground"
                          : "border-transparent text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                      )}
                    >
                      <Icon className="size-4" aria-hidden />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </PopoverContent>
      )}
    </Popover>
  );
}
