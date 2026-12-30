'use strict';
/* Giải mã data.bin (PBKDF2-SHA256 + AES-256-GCM) trong trình duyệt, rồi mới nạp ứng dụng. */
(() => {
  const $ = s => document.querySelector(s), msg = m => { $('#msg').textContent = m; }, SUB = crypto.subtle;
  // Khoá được nhớ ở dạng không trích xuất được, mật khẩu không bao giờ được lưu.
  const db = (mode, fn) => new Promise((ok, no) => {
    const o = indexedDB.open('reading-lock', 1); o.onupgradeneeded = () => o.result.createObjectStore('k'); o.onerror = () => no(o.error);
    o.onsuccess = () => { const r = fn(o.result.transaction('k', mode).objectStore('k')); r.onsuccess = () => { ok(r.result); o.result.close(); }; r.onerror = () => no(r.error); };
  });
  const file = () => fetch('data.bin', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error('net'); return r.arrayBuffer(); }).then(b => new Uint8Array(b));
  let data; const get = () => data ||= file().catch(e => { data = null; throw e; });
  const derive = async (pw, b) => SUB.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: b.slice(0, 16), iterations: 600000 },
    await SUB.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  async function open(key, b) {
    const z = await SUB.decrypt({ name: 'AES-GCM', iv: b.slice(16, 28) }, key, b.slice(28));
    const o = await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
    window.CDI_INDEX = o.index; window.CDI_TESTS = o.tests; $('#app').innerHTML = '';
    const s = document.createElement('script'); s.src = 'js/app.js'; document.body.append(s);
  }
  $('#gate').onsubmit = async e => {
    e.preventDefault(); const go = $('#go'), keep = $('#keep').checked; go.disabled = true; msg('Đang mở khoá…');
    let b; try { b = await get(); } catch { msg('Không tải được dữ liệu. Kiểm tra mạng rồi thử lại.'); go.disabled = false; return; }
    try { const key = await derive($('#pw').value.toLowerCase().replace(/[^a-z0-9]/g, ''), b); await open(key, b); if (keep) await db('readwrite', s => s.put(key, 'key')).catch(() => { }); }
    catch (err) { if ($('#gate')) { msg(err.name === 'OperationError' ? 'Mật khẩu chưa đúng. Kiểm tra lại rồi thử lần nữa.' : 'Trình duyệt này không mở được. Hãy cập nhật trình duyệt rồi thử lại.'); go.disabled = false; $('#pw').select(); } }
  };
  db('readonly', s => s.get('key')).then(async k => { if (k) await open(k, await get()); }).catch(() => { });
})();
