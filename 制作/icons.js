
const strokes={
  tune:'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h3m4 0h11M11 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0M17 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0M10 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  search:'M16 16l5 5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0',
  expand:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',
  contract:'M9 3v6H3M21 9h-6V3M15 21v-6h6M3 15h6v6',
  home:'M3 21h18M5 18h14M6 18v-7m4 7v-7m4 7v-7m4 7v-7M2 9c4 0 7-2 10-6 3 4 6 6 10 6l-2 2H4zM12 1v2M9 7h6M2 8v1m20-1v1',
  clan:'M12 8v4M5 16v-4h14v4M12 12v4M10 3h4v5h-4zM3 16h4v5H3zM10 16h4v5h-4zM17 16h4v5h-4z',
  shop:'M4 3h16l2 6c-1 4-5 3-5 0-1 4-5 3-5 0-1 4-5 3-5 0-1 4-5 3-5 0zM4 12v9h16v-9M8 21v-6h5v6M16 15h1M8 4 7 9m9-5 1 5m-5-5v5',
  office:'M6 13V9q0-7 6-7t6 7v4M6 10q6-2 12 0M5 14q7-3 14 0v6H5zM5 15l-4-3v4l4 2m14-3 4-3v4l-4 2M11 16h2v2h-2z',
  logs:'M7 3h13a2 2 0 1 1-2 2v13a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3h10a3 3 0 0 0 3 3M5 18V5q0-2 2-2M8 8h7m-7 4h5',
  music:'M9 17V5l11-2v12M9 9l11-2M9 17c0 5-8 6-7 2 0-2 4-4 7-2zm11-2c0 5-8 6-7 2 0-2 4-4 7-2z',
  mute:'M9 17V5l10-2v7M9 9l10-2M9 17c0 5-8 6-7 2 0-2 4-4 7-2zm6-4 6 6m0-6-6 6',
  save:'M3 3h15l3 3v15H3zM7 3v6h9V3M7 21v-8h10v8M13 5v2',
  help:'M8 8a4 4 0 1 1 6 3.46q-2 1-2 3M12 18v.3',
  back:'M15 5l-7 7 7 7', arrow:'M9 5l7 7-7 7', close:'M5 5l14 14M19 5 5 19',
  pin:'M19 10q0 5-7 12Q5 15 5 10a7 7 0 0 1 14 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  book:'M12 6C9 4 6 3 2 4v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-4-1-7 0-10 2v15M5 8l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1',
  sword:'M8 13 18 3l4-1-1 4-10 10M5 11l8 8m-5-3-5 5m-1-2 3 3M10 7 7 4 3 3l1 4 3 3m7 7 5-5m-3 3 5 5m-2 1 3-3',
  heart:'M12 21S2 15 2 8.5C2 3 9 1 12 7c3-6 10-4 10 1.5C22 15 12 21 12 21zM3 12h5l2-3 3 6 2-3h6',
  smile:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 14q4 6 8 0M8 9v1m8-1v1',
  flower:'M12 9C6-3 1 6 7 10-4 8 2 20 8 15 1 24 15 25 12 16c4 11 13 1 5-2 11 0 4-12-1-5 6-9-5-10-4 0M14.6 12a2.6 2.6 0 1 1-5.2 0 2.6 2.6 0 1 1 5.2 0',
  users:'M14.5 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 20c0-9 15-9 15 0H3zM17 5c4 .3 4 6 0 7m1 2q4 1 4 6h-1',
  switch:'M3 7h17l-4-4M21 17H4l4 4',
  plan:'M4 3h8m-8 0v18h17V11M17 4l3-2 2 2-2 3-8 8-4 1 1-4zM15 6l3 3M2 7h4m-4 5h4m-4 5h4',
  next:'M3 12h17M14 5l7 7-7 7',
  auto:'M3 5v14l9-7zM13 5v14l9-7z',
  pause:'M7 4v16m10-16v16',check:'M4 13l5 5 11-12',
  flag:'M5 22V3q4-3 8 0t8 0v11q-4 3-8 0t-8 0',
  star:'M12 2q0 10 10 10-10 0-10 10 0-10-10-10Q12 12 12 2',
  male:'M16 14a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0M15 9l6-6m-6 0h6v6',
  female:'M18 8a6 6 0 1 1-12 0 6 6 0 1 1 12 0M12 14v8M8 18h8',
  coin:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9h6v6H9z',
  world:'M3 6l6-2.5L15 6l6-2.5v14.5L15 20.5 9 18l-6 2.5V6zM9 3.5V18M15 6v14.5',
  shield:'M12 3l8 3v6c0 4.8-3.2 8.2-8 9.5C7.2 20.2 4 16.8 4 12V6l8-3zM12 8v6M9 11h6',
  alert:'M12 3L2.5 20h19L12 3zM12 9.5v4.5M12 17v.5',
  dice:'M4 4h16v16H4zM8.5 8.5h.1M15.5 8.5h.1M12 12h.1M8.5 15.5h.1M15.5 15.5h.1',
  spark:'M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2L12 2z'
};
function icon(key,size=20){
  return `<svg width="${size}" height="${size}" aria-hidden="true" class="ic ic-${key}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${strokes[key]}"/></svg>`;
}
function gem(key){
 const shapes={
   gold:`<g stroke="#9c5e18" stroke-width="1"><path fill="#ecaa3a" d="M2 11Q15 0 32 10l-3 8Q17 29 5 18Z"/><ellipse fill="#fff0a6" cx="17" cy="11" rx="14.8" ry="6.5"/><path fill="#f5b638" d="M9 15C7 2 25 1 25 15Q18 19 9 15Z"/><path fill="#ffda66" d="M2 11Q17 22 32 10l-3 9Q17 31 5 19Z"/></g><path fill="#fff9bf" d="M10 12q3-7 9-5l-4 2-1 3zM6 16l15 3-12 1z"/>`,
   fame:`<g stroke="#a26a2e"><path d="m12 15-4 12 6-3 3 4 1-12m4-1 4 12-6-3-3 4-1-12" fill="#c66c3b"/><circle cx="17" cy="12" r="10" fill="#f4cf81"/><circle cx="17" cy="12" r="7.5" fill="#f3b451"/><path fill="#fff0b0" d="M17 5q0 7-7 7 7 0 7 7 0-7 7-7-7 0-7-7"/></g>`,
   kin:`<g stroke="#265e58" stroke-width="1.1" fill="#82aaa0"><circle cx="8.5" cy="11" r="4"/><circle cx="25.5" cy="11" r="4"/><path d="M1 23q0-13 15-5h2q15-8 15 5z"/><circle fill="#568880" cx="17" cy="8" r="5.5"/><path fill="#568880" d="M7 26q0-22 20 0z"/></g>`
 };
 return `<svg aria-hidden="true" class="gem" viewBox="0 0 34 30">${shapes[key]}</svg>`;
}
function blossom(){
 return `<svg aria-hidden="true" viewBox="0 0 40 40" class="blossom">${[0,72,144,216,288].map(a=>`<path transform="rotate(${a} 20 20)" d="M20 20C2 5 19-3 20 5c5-9 15 4 0 15Z" fill="currentColor" stroke="#fff9e5" stroke-width=".6"/>`).join('')}<circle cx="20" cy="20" r="4" fill="#f5d086"/></svg>`;
}

