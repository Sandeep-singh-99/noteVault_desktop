import type { JSX } from 'react'

function App(): JSX.Element {
  return (
    <main className="flex h-screen items-center justify-center bg-zinc-950 text-white">
      <div className="space-y-4 text-center">
        <h1 className="text-4xl font-bold">Electron Desktop App</h1>

        <p className="text-zinc-400">React + TypeScript + Tailwind CSS</p>

        <button className="rounded-lg bg-white px-6 py-3 font-medium text-black hover:bg-zinc-200">
          Get Started
        </button>
      </div>
    </main>
  )
}

export default App
