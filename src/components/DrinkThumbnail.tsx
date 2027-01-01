import { useState } from 'react';
import type { ManagedMenuItem } from '../utils/catalog';

// Small, local illustrations keep the menu useful before a photo is uploaded.
const peach = (
  <>
    <circle r="26" fill="#ffeadb" />
    <path fill="#ff9566" d="M0-8C-17-16-19 7-2 14C1 16 12 9 14-1C15-9 6-12 0-8Z" />
    <path fill="#f87555" d="M0-8C14-14 21 3 1 14C-2 15 7 3 0-8Z" />
    <path fill="#25835a" d="M0-9Q2-18 12-17Q9-9 0-9" />
    <path d="M-10 0Q-10-4-6-5" stroke="#ffd7a3" strokeWidth="2.5" fill="none" />
  </>
);

const mango = (
  <>
    <circle r="26" fill="#fff1ca" />
    <path fill="#f6a21b" d="M5-12C18-10 16 6 5 12C-4 17-17 13-15 7C-8 0-7-14 5-12" />
    <path fill="#ffc533" d="M5-12C15-9 7 14-14 10C-18 7-10 6-7-4Q-4-13 5-12" />
    <path fill="#25835a" d="M5-11Q3-20-7-19Q-5-10 5-11" />
    <path d="M9-9Q10-14 13-14" stroke="#337752" strokeWidth="2" fill="none" />
    <path d="M-4-3Q-2-7 1-7" stroke="#fff0ac" strokeWidth="2.6" fill="none" />
  </>
);

const strawberry = (
  <>
    <circle r="26" fill="#ffe4e6" />
    <path fill="#ea4145" d="M0-10C-20-14-14 4-3 14Q0 17 4 13C15 3 19-13 0-10" />
    <path fill="#25835a" d="M-2-11Q0-17 3-18L4-12L12-13L6-8L7-5L0-8L-7-5L-5-9L-12-13Z" />
    <path stroke="#ffe6a9" strokeWidth="1.8" d="M-8-3v1M-2-2v1M6-2v1M-5 3v1M2 4v1M0 9v1" />
  </>
);

const cookie = (
  <>
    <circle r="26" fill="#eae7f2" />
    <circle cx="1" cy="1" r="14" fill="#392d40" />
    <circle cx="1" cy="-1" r="13" fill="white" />
    <circle cy="-3" r="13" fill="#503e48" />
    <circle cy="-3" r="10" stroke="#82665e" fill="none" />
    <circle cy="-3" r="7" strokeWidth="2.5" strokeDasharray="0.2 5.3" stroke="#291f31" fill="none" />
    <circle cy="-3" r="4" fill="#2e2539" />
  </>
);

const biscuit = (
  <>
    <circle r="26" fill="#fbebdc" />
    <g transform="rotate(26)">
      <rect x="-10" y="-15" width="21" height="32" fill="#9a4e24" rx="5" />
      <rect x="-11" y="-17" width="21" height="32" fill="#cd733a" rx="5" />
      <rect x="-8" y="-14" width="15" height="26" rx="3" stroke="#ed9853" fill="none" />
      <path stroke="#9e4827" strokeWidth="2" d="M-4-7h7M-4-1h7M-4 5h7" />
    </g>
  </>
);

const banana = (
  <>
    <circle r="26" fill="#fff5ce" />
    <path fill="#f0a91b" d="M-15 4C-4 11 12-1 9-14L13-15C20 3 5 23-13 10Z" />
    <path fill="#ffd843" d="M-15 4C-3 6 9 0 9-13L12-14C16 2 1 17-13 8Z" />
    <path stroke="#7b492f" strokeWidth="3" d="M10-14L12-15M-15 4L-14 6" />
  </>
);

function cup(color: string, background: string, hot = false) {
  return (
    <>
      <circle r="26" fill={background} />
      {hot ? (
        <g stroke="#75442e" fill="none" strokeWidth="1.7">
          <path d="M9 0h3a5 5 0 0 1 0 10H8M-7 15H9" />
          <path d="M-6-8c-4-4 3-5 0-9M1-8c-4-4 3-5 0-9" opacity=".6" />
          <path fill="white" d="M-13-4H9v9a8 8 0 0 1-8 8h-6a8 8 0 0 1-8-8Z" />
          <ellipse cx="-2" cy="-4" rx="11" ry="3.5" fill={color} />
        </g>
      ) : (
        <>
          <path d="M3-6L7-16L12-17" stroke="#104a76" strokeWidth="2" fill="none" />
          <path d="M-11-7H11L8 15H-8Z" stroke="#104a76" strokeWidth="1.5" fill="white" />
          <path d="M-9-3H9L6.7 13H-6.7Z" fill={color} />
          <path d="M-5 1l.5 6" stroke="white" strokeWidth="1.6" />
          <circle cx="-8" cy="-9" r="6" fill={color} />
          <path d="M-12-9h8M-8-13v8" stroke="white" opacity=".85" />
        </>
      )}
    </>
  );
}

const juice = cup('#ffac21', '#fff2cb');
const mint = cup('#69b967', '#dff4eb');
const rose = cup('#ec6b94', '#ffe7ef');
const coffee = cup('#995936', '#fbeadd', true);
const tea = cup('#ef9b25', '#fff0d8', true);
const shake = cup('#bd8056', '#e5f0f7');

function illustration({ name_ar: name, categoryId }: ManagedMenuItem) {
  if (categoryId === 7 || categoryId === 8) return /شاي|اعشاب|سيدر/.test(name) ? tea : coffee;
  if (categoryId === 4 || name.includes('كيوي')) return mint;
  if (categoryId === 9 || name.includes('ورد')) return rose;
  if (/أ?وريو|اوريو/.test(name)) return cookie;
  if (name.includes('لوتس')) return biscuit;
  if (/شوك|كرام|كرامل|كلاسيك/.test(name)) return shake;
  if (name.includes('خوخ')) return peach;
  if (/فرا?ول/.test(name)) return strawberry;
  if (name.includes('موز')) return banana;
  if (/ما?نج/.test(name) && categoryId !== 2) return mango;
  return [3, 6, 10].includes(categoryId) ? shake : juice;
}

export function DrinkThumbnail({ item }: { item: ManagedMenuItem }) {
  const [failedUrl, setFailedUrl] = useState<string>();
  const size = 'size-[52px] shrink-0 rounded-full max-[359px]:size-10';
  if (item.imageUrl && item.imageUrl !== failedUrl) {
    return (
      <img
        src={item.imageUrl}
        alt=""
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailedUrl(item.imageUrl)}
        className={`${size} object-cover`}
      />
    );
  }
  return (
    <svg viewBox="-26 -26 52 52" aria-hidden="true" strokeLinecap="round" className={size}>
      {illustration(item)}
    </svg>
  );
}
