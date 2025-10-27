import { pongThemes, PongTheme } from "@/lib/themes";

interface ThemeSelectorProps {
  currentTheme: PongTheme;
  onThemeChange: (theme: PongTheme) => void;
}

export function ThemeSelector({
  currentTheme,
  onThemeChange,
}: ThemeSelectorProps) {
  return (
    <div className="grid grid-cols-2 gap-2 justify-center">
      {pongThemes.map((theme) => (
        <button
          key={theme.id}
          onClick={() => onThemeChange(theme)}
          className={`
            px-3 py-2 rounded-lg transition-all duration-300 text-xs font-medium border
            ${
              currentTheme.id === theme.id
                ? "border-[#FFD700]/60 bg-[#FFD700]/5 shadow-md transform scale-105"
                : "border-[#FFD700]/20 bg-black/10 hover:border-[#FFD700]/40 hover:bg-black/20 hover:scale-105"
            }
          `}
          style={{
            color: currentTheme.id === theme.id ? "#FFD700" : "#CCCCCC",
            boxShadow:
              currentTheme.id === theme.id
                ? `0 0 15px ${theme.colors.paddle}20`
                : "none",
          }}
        >
          <div className="flex items-center justify-center space-x-1">
            <span className="text-sm">{theme.centerSymbol}</span>
            <span className={`font-semibold ${theme.fontFamily}`}>
              {theme.name}
            </span>
          </div>
          {currentTheme.id === theme.id && (
            <div className="mt-1 pt-1 border-t border-[#FFD700]/20">
              <div 
                className="w-full h-1 rounded-full opacity-60"
                style={{
                  background: `linear-gradient(to right, ${theme.colors.background}, ${theme.colors.paddle}, ${theme.colors.accent})`
                }}
              />
            </div>
          )}
        </button>
      ))}
    </div>
  );
}
