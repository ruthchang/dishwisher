"use client";
export default function FavoritePlateIcon({active=false,onClick,className=""}:{active?:boolean;onClick?:()=>void;className?:string}) {
 return <button type="button" onClick={onClick} aria-label="Favorite" aria-pressed={active} title="Favorite" className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md transition-colors ${active?"text-[#0f766e]":"text-[#78716c]"} ${className}`}>
 <svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill={active?"currentColor":"none"} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/></svg>
 </button>;
}
