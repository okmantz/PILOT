import { $, html, ic } from '../core/dom.js';
import { auth, replaceState, defaultState } from '../core/store.js';
import { toast, esc } from '../core/ui.js';
import { loadDemo } from '../data/demo.js';

export default function view(root, { onDone }) {
  let mode = auth.count() ? 'login' : 'signup';
  const draw = () => {
    root.innerHTML = `<div class="auth"><div class="auth-l"><div class="logo" style="padding:0 0 28px"><i>${ic('bolt', 16)}</i>FORGE</div>
    <h1>Turn any idea into a business that <span class="grad-t">prints money</span>.</h1>
    <p class="mut" style="font-size:16px;margin:16px 0 26px;max-width:480px">Websites, funnels, video sales letters, ads, CRM, dialer, email &amp; SMS, automations — and a coach that tells you exactly what to do next. All in one place, all stored privately on your device.</p>
    <div class="col" style="gap:14px">${[['flag', 'A guided roadmap from first idea to first customer'], ['globe', 'Drag-and-drop sites, funnels and forms with premium templates'], ['megaphone', 'Ad studio, ad-library research and metrics diagnosis'], ['phone', 'CRM, pipeline, power-dialer, sequences and automations']].map(([i, t]) => `<div class="row"><span class="step-n" style="color:var(--brand2)">${ic(i, 15)}</span><span>${t}</span></div>`).join('')}</div></div>
    <div class="auth-r"><form class="card pad" id="af" style="width:min(400px,100%)"><h2 style="font-size:22px">${mode === 'login' ? 'Welcome back' : 'Create your account'}</h2><p class="mut sm mb16">${mode === 'login' ? 'Sign in to your workspace.' : 'Free forever. Your data stays in this browser.'}</p><div class="frm">
    ${mode === 'signup' ? `<label class="fld"><span>Your name</span><input class="inp" name="name" autocomplete="name" required></label>` : ''}
    <label class="fld"><span>Email</span><input class="inp" name="email" type="email" autocomplete="email" required></label>
    <label class="fld"><span>Password</span><input class="inp" name="password" type="password" autocomplete="${mode === 'login' ? 'current-password' : 'new-password'}" minlength="6" required></label>
    <div class="sm" id="err" style="color:var(--bad);min-height:18px"></div>
    <button class="btn pri lg block" type="submit">${mode === 'login' ? 'Sign in' : 'Create account'} ${ic('arrowR', 16)}</button></div>
    <div class="hr"></div><div class="row jb sm"><a href="#" id="sw" class="mut">${mode === 'login' ? 'Need an account? Sign up' : 'Have an account? Sign in'}</a><a href="#" id="demo" style="color:var(--brand2)">Try the demo →</a></div>
    <p class="xs mut2 mt16">${ic('lock', 12)} Accounts are stored on this device only. Nothing is uploaded. Export a backup from Settings to move to another device.</p></form></div></div>`;
    $('#sw').onclick = e => { e.preventDefault(); mode = mode === 'login' ? 'signup' : 'login'; draw(); };
    $('#demo').onclick = async e => {
      e.preventDefault();
      try { try { await auth.signup({ name: 'Demo User', email: 'demo@forge.local', password: 'demo1234' }); } catch { await auth.login('demo@forge.local', 'demo1234'); } loadDemo(); toast('Demo workspace loaded'); onDone(); } catch (x) { $('#err').textContent = x.message; }
    };
    $('#af').onsubmit = async e => {
      e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); const b = $('button[type=submit]', e.target); b.disabled = true;
      try { if (mode === 'login') await auth.login(f.email, f.password); else await auth.signup(f); onDone(); } catch (x) { $('#err').textContent = x.message; b.disabled = false; }
    };
  };
  draw();
}
