const paths = {
  arrow: 'M4 12h16m-6-6 6 6-6 6', chevron: 'm9 5 7 7-7 7', play: 'm8 5 11 7-11 7Z', pause: 'M8 5v14M16 5v14', reset: 'M3 10a9 9 0 1 1 2 8M3 4v6h6',
  files: 'M8 3h9l4 4v13H8V3Zm9 0v5h4M4 7H3v14h12M11 12h7m-7 4h5', chunks: 'M4 3h16v5H4zM4 11h16v4H4zM4 18h16v3H4z', vector: 'M4 6h2m4 0h2m4 0h4M4 12h5m4 0h2m4 0h1M4 18h2m4 0h6m4 0h0',
  database: 'M20 6c0 2-3.6 3-8 3S4 8 4 6s3.6-3 8-3 8 1 8 3ZM4 6v12c0 2 3.6 3 8 3s8-1 8-3V6M4 12c0 2 3.6 3 8 3s8-1 8-3', question: 'M5 5h14v11H9l-4 4V5Zm5 4a2 2 0 1 1 3 1.7c-.8.4-1 1-1 1.3m0 2h.01', search: 'M20 20l-5-5M17 10A7 7 0 1 1 3 10a7 7 0 0 1 14 0Z', prompt: 'M5 3h14v18H5zM8 7h8M8 11h8M8 15h5m-5 3h8',
  sparkles: 'm12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3ZM20 2v4m-2-2h4', book: 'M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1m0-15c3-2 6-2 9-1v15c-3-1-6-1-9 1V5Z', check: 'm5 12 4 4L19 6', close: 'm6 6 12 12M6 18 18 6', info: 'M12 11v6m0-10h.01M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0Z', route: 'M5 5h7a4 4 0 0 1 0 8H9a4 4 0 0 0 0 8h10M5 2v6m14 10v4', code: 'm8 7-5 5 5 5m8-10 5 5-5 5m-3-14-2 18',
}
export default function Icon({ name, size = 20, ...props }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}><path d={paths[name] || paths.files} /></svg>
}
