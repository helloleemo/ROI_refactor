import CssBaseline from "@mui/material/CssBaseline"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import type { PaletteMode } from "@mui/material"
import useMediaQuery from "@mui/material/useMediaQuery"
import { ThemeProvider } from "@mui/material/styles"
import { useEffect, useState } from "react"
import { createRoot } from 'react-dom/client'
import { RouterProvider } from "react-router-dom"
import { router } from './routes/routes'
import { darkTheme, lightTheme } from './settings/theme'
import { ThemeModeProvider } from "@/hooks/useThemeMode"
import "./settings/main.css"
import "./settings/highchartsSetup"
import './settings/i18n'
import { LanguageProvider } from "@/contexts/LanguageContext"
import { ProjectProvider } from "./contexts/ProjectContext"
import i18n, { getStoredLanguage } from "./settings/i18n"
import ToasterCustom from "@/components/ToasterCustom"


const THEME_MODE_STORAGE_KEY = "theme-mode"

function AppRoot() {
  // theme mode
  const prefersDarkMode = useMediaQuery("(prefers-color-scheme: dark)")
  const [mode, setMode] = useState<PaletteMode>("light")

  // tanstack
  const [queryClient] = useState(() => new QueryClient());


  useEffect(() => {
    const storedMode = window.localStorage.getItem(THEME_MODE_STORAGE_KEY)

    if (storedMode === "light" || storedMode === "dark") {
      setMode(storedMode)
      return
    }

    setMode(prefersDarkMode ? "dark" : "light")
  }, [prefersDarkMode])

  useEffect(() => {
    window.localStorage.setItem(THEME_MODE_STORAGE_KEY, mode)
  }, [mode])

  const toggleTheme = () => {
    setMode((prevMode) => (prevMode === "light" ? "dark" : "light"))
  }

  const theme = mode === "dark" ? darkTheme : lightTheme

  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <ProjectProvider>
          <ThemeModeProvider mode={mode} setMode={setMode} toggleTheme={toggleTheme}>
            <ThemeProvider theme={theme}>
              <CssBaseline />
              <RouterProvider router={router} />
              <ToasterCustom />
            </ThemeProvider>
          </ThemeModeProvider>
        </ProjectProvider>
      </LanguageProvider>
    </QueryClientProvider>
  )
}

i18n.loadLanguages(getStoredLanguage()).then(() => {
  createRoot(document.getElementById("root")!).render(<AppRoot />);
});

// createRoot(document.getElementById('root')!)
//   .render(
//     <AppRoot />
//   )
