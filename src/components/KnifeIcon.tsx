"use client";
export default function KnifeIcon({active=false,onClick,className=""}:{active?:boolean;onClick?:()=>void;className?:string}) {
 return <button type="button" onClick={onClick} aria-label="Recommend" aria-pressed={active} title="Recommend" className={`inline-flex min-h-11 px-1 gap-1 text-xs font-semibold shrink-0 items-center justify-center rounded-md transition-colors ${active?"text-[#0f766e]":"text-[#78716c]"} ${className}`}>
 <svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill={active?"currentColor":"none"} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M7 10v11H3V10z M7 10l5-8c3 0 3 3 2 7h5a2 2 0 0 1 2 2.5l-2 8a2 2 0 0 1-2 1.5H7z"/></svg>
 {active ? "Recommended" : "Recommend"}
 </button>;
}
