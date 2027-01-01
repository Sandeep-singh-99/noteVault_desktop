export const emojiGroups = [
  [
    'Faces',
    '😀:grin 😃:smile 😄:happy 😁:beam 😆:laugh 😅:sweat 😂:funny 🤣:joy 😊:blush 😇:angel 🙂:slight 🙃:upside 😉:wink 😌:relief 😍:heart-eyes 🥰:love 😘:kiss 😎:cool 🤓:nerd 🥳:party 🤔:thinking 🤗:hug 😴:sleep 😢:sad 😭:cry 😱:scream 😡:angry 🤯:mind-blown 🫡:salute 🥹:tears'
  ],
  [
    'Reactions',
    '👍:like 👎:dislike 👏:clap 🙌:celebrate 🤝:handshake 🙏:prayer 💪:strong 👋:wave ✌️:peace 👌:ok 🤞:luck 👀:eyes 💯:hundred ❤️:red-heart 🧡:orange-heart 💛:yellow-heart 💚:green-heart 💙:blue-heart 💜:purple-heart 🖤:black-heart'
  ],
  [
    'Notes',
    '✅:check ❌:cross ⚠️:warning ❗:exclamation ❓:question 💡:idea 📌:pin 📍:location ✏️:pencil 📝:memo 📚:books 📂:folder 📅:calendar 🔗:link 🔒:lock 🔍:search 📊:chart 🎯:target ⏰:alarm 🔔:bell'
  ],
  [
    'Favorites',
    '⭐:star ✨:sparkles 🔥:fire 🚀:rocket 🎉:party 🏆:trophy 💎:diamond 🌈:rainbow ☀️:sun 🌙:moon 🌱:plant 🌻:flower 🌍:earth ☕:coffee 🍕:pizza 🐱:cat 🐶:dog 💻:laptop 🛠️:tools 🐛:bug'
  ]
] as const

export interface EmojiEntry {
  icon: string
  name: string
  group: string
}

export const allEmojis: EmojiEntry[] = emojiGroups.flatMap(([group, icons]) =>
  icons.split(' ').map((item) => {
    const [icon, name] = item.split(':')
    return { icon, name, group }
  })
)

export function getEmojiQuery(beforeCaret: string): { start: number; query: string } | null {
  // Trigger immediately on `:` at line start or after whitespace (or with an optional filter).
  // Still ignores URLs (https:) and times (12:30) because they are not preceded by start/whitespace.
  const match = /(^|\s):([a-z0-9-]{0,20})$/i.exec(beforeCaret)
  if (!match) return null
  const start = match.index + match[1].length
  return { start, query: match[2].toLowerCase() }
}

export function filterEmojis(query: string, limit = 8): EmojiEntry[] {
  const term = query.trim().toLowerCase()
  if (!term) return allEmojis.slice(0, limit)
  const starts: EmojiEntry[] = []
  const contains: EmojiEntry[] = []
  for (const entry of allEmojis) {
    if (entry.name.startsWith(term)) starts.push(entry)
    else if (entry.name.includes(term) || entry.group.toLowerCase().includes(term))
      contains.push(entry)
  }
  return [...starts, ...contains].slice(0, limit)
}
