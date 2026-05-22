'use client'

export default function Greeting({ name }: { name: string }) {
  const hour = new Date().getHours()
  const word = hour < 12 ? 'Buenos días' : hour < 20 ? 'Buenas tardes' : 'Buenas noches'
  return (
    <h1 className="text-[22px] font-bold text-gray-900">
      {word}, {name}
    </h1>
  )
}
