import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { KeyRound, LogOut, ShieldCheck, Trash2, UserPlus, Users, X, Lock } from 'lucide-react';

export type Permission = 'playout' | 'editRundown' | 'dataHub' | 'output' | 'designer' | 'manageTemplates';
export type Role = 'admin' | 'producer' | 'operator' | 'viewer';

export interface AuthUser {
  username: string;
  displayName: string;
  role: Role;
  permissions: Permission[];
  isMaster: boolean;
  mustChangePassword: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  isAdmin: boolean;
  can: (permission: Permission) => boolean;
  logout: () => void;
  openAccount: () => void;
  openUsers: () => void;
}

// Used by overlay / output windows, which are not behind the sign-in screen
const FULL_ACCESS: AuthContextValue = {
  user: null,
  isAdmin: true,
  can: () => true,
  logout: () => {},
  openAccount: () => {},
  openUsers: () => {},
};

const AuthContext = createContext<AuthContextValue>(FULL_ACCESS);
export const useAuth = () => useContext(AuthContext);

const TOKEN_KEY = 'studio-gfx-auth-token';

const api = async (path: string, options: { method?: string; body?: unknown; token?: string | null } = {}) => {
  const res = await fetch(path, {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`);
  return data;
};

const PERMISSION_LABELS: Record<Permission, string> = {
  playout: 'Take on / off air, cut, clear',
  editRundown: 'Edit rundown (add, remove, reorder)',
  dataHub: 'Data Hub (media, shows, data)',
  output: 'Output & keying settings',
  designer: 'Use the Designer',
  manageTemplates: 'Upload / delete templates',
};

const ALL_PERMS = Object.keys(PERMISSION_LABELS) as Permission[];

const ROLE_LABELS: Record<Role, string> = {
  admin: 'Administrator (full access)',
  producer: 'Producer',
  operator: 'Operator',
  viewer: 'Viewer (view only)',
};

const ROLE_DEFAULTS: Record<Role, Permission[]> = {
  admin: ALL_PERMS,
  producer: ['playout', 'editRundown', 'dataHub', 'output', 'manageTemplates'],
  operator: ['playout', 'editRundown'],
  viewer: [],
};

const inputCls =
  'w-full px-3 py-2 rounded-lg bg-[#0b1220] border border-[#22314f] text-sm text-slate-100 outline-none focus:border-sky-500';
const btnCls =
  'px-3 py-2 rounded-lg bg-[#1d63ed] hover:bg-[#2b72ff] disabled:opacity-50 text-white text-sm font-semibold cursor-pointer';

const Modal: React.FC<{ title: string; onClose?: () => void; children: React.ReactNode; wide?: boolean }> = ({
  title,
  onClose,
  children,
  wide,
}) => (
  <div className="fixed inset-0 z-[300] bg-black/70 flex items-center justify-center p-4">
    <div className={`w-full ${wide ? 'max-w-2xl' : 'max-w-sm'} rounded-2xl bg-[#0f1626] border border-[#22314f] shadow-2xl p-5 text-slate-100`}>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base font-bold">{title}</h2>
        {onClose && (
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      {children}
    </div>
  </div>
);

const ChangePasswordForm: React.FC<{ token: string; onDone: (u: AuthUser) => void; onCancel?: () => void }> = ({
  token,
  onDone,
  onCancel,
}) => {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [error, setError] = useState('');
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = await api('/api/auth/change-password', {
        method: 'POST',
        token,
        body: { currentPassword: current, newPassword: next },
      });
      onDone(data.user);
    } catch (err: any) {
      setError(err.message);
    }
  };
  return (
    <form onSubmit={submit} className="space-y-3">
      <input className={inputCls} type="password" placeholder="Current password" value={current} onChange={(e) => setCurrent(e.target.value)} />
      <input className={inputCls} type="password" placeholder="New password (min 6 characters)" value={next} onChange={(e) => setNext(e.target.value)} />
      {error && <p className="text-xs text-rose-400">{error}</p>}
      <div className="flex gap-2 justify-end">
        {onCancel && (
          <button type="button" onClick={onCancel} className="px-3 py-2 rounded-lg bg-[#1a2540] text-slate-200 text-sm cursor-pointer">
            Later
          </button>
        )}
        <button type="submit" className={btnCls}>Change password</button>
      </div>
    </form>
  );
};

const UserManager: React.FC<{ token: string; me: AuthUser; onClose: () => void }> = ({ token, me, onClose }) => {
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ username: '', password: '', displayName: '', role: 'operator' as Role });
  const [perms, setPerms] = useState<Permission[]>(ROLE_DEFAULTS.operator);

  const load = useCallback(async () => {
    try {
      setUsers((await api('/api/auth/users', { token })).users);
    } catch (err: any) {
      setError(err.message);
    }
  }, [token]);
  useEffect(() => {
    load();
  }, [load]);

  const run = async (fn: () => Promise<unknown>) => {
    setError('');
    try {
      await fn();
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const patch = (u: AuthUser, body: unknown) =>
    run(() => api(`/api/auth/users/${encodeURIComponent(u.username)}`, { method: 'PATCH', token, body }));

  return (
    <Modal title="User accounts & permissions" onClose={onClose} wide>
      <div className="space-y-2 max-h-64 overflow-auto mb-4">
        {users.map((u) => (
          <div key={u.username} className="flex flex-wrap items-center gap-3 px-3 py-2 rounded-lg bg-[#0b1220] border border-[#1e2c4a]">
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold truncate">
                {u.displayName} <span className="text-slate-500 font-mono text-xs">@{u.username}</span>
              </div>
              <div className="text-[11px] text-slate-400">{u.isMaster ? 'Master administrator' : ROLE_LABELS[u.role]}</div>
            </div>
            {u.role !== 'admin' && (
              <div className="flex flex-wrap gap-x-3 gap-y-1 basis-full order-last">
                {ALL_PERMS.map((p) => (
                  <label key={p} className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={u.permissions.includes(p)}
                      onChange={() =>
                        patch(u, { permissions: u.permissions.includes(p) ? u.permissions.filter((x) => x !== p) : [...u.permissions, p] })
                      }
                    />
                    {PERMISSION_LABELS[p]}
                  </label>
                ))}
              </div>
            )}
            {!u.isMaster && (
              <>
                <select
                  title="Role"
                  value={u.role}
                  disabled={u.username === me.username}
                  onChange={(e) => {
                    const role = e.target.value as Role;
                    patch(u, { role, permissions: ROLE_DEFAULTS[role] });
                  }}
                  className="px-2 py-1 rounded-md bg-[#0b1220] border border-[#22314f] text-[11px] text-slate-200 disabled:opacity-40"
                >
                  {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
                    <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                  ))}
                </select>
                <button
                  type="button"
                  title="Reset password"
                  onClick={() => {
                    const password = window.prompt(`New password for ${u.username} (min 6 characters)`);
                    if (password) patch(u, { password });
                  }}
                  className="text-slate-400 hover:text-amber-300 cursor-pointer"
                >
                  <KeyRound className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  title="Delete user"
                  disabled={u.username === me.username}
                  onClick={() => {
                    if (window.confirm(`Delete user ${u.username}?`)) {
                      run(() => api(`/api/auth/users/${encodeURIComponent(u.username)}`, { method: 'DELETE', token }));
                    }
                  }}
                  className="text-slate-400 hover:text-rose-400 disabled:opacity-30 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        ))}
      </div>

      <div className="border-t border-[#1e2c4a] pt-3 space-y-2">
        <div className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
          <UserPlus className="w-3.5 h-3.5" /> Add user
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input className={inputCls} placeholder="Username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
          <input className={inputCls} placeholder="Display name" value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} />
          <input className={inputCls} type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <select
            className={inputCls}
            value={form.role}
            onChange={(e) => {
              const role = e.target.value as Role;
              setForm({ ...form, role });
              setPerms(ROLE_DEFAULTS[role]);
            }}
          >
            {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
              <option key={r} value={r}>{ROLE_LABELS[r]}</option>
            ))}
          </select>
        </div>
        {form.role !== 'admin' && (
          <div className="grid grid-cols-2 gap-x-4 gap-y-1">
            {ALL_PERMS.map((p) => (
              <label key={p} className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                <input type="checkbox" checked={perms.includes(p)} onChange={() => setPerms(perms.includes(p) ? perms.filter((x) => x !== p) : [...perms, p])} />
                {PERMISSION_LABELS[p]}
              </label>
            ))}
          </div>
        )}
        {error && <p className="text-xs text-rose-400">{error}</p>}
        <div className="flex justify-end">
          <button
            type="button"
            className={btnCls}
            onClick={() =>
              run(async () => {
                await api('/api/auth/users', { method: 'POST', token, body: { ...form, permissions: perms } });
                setForm({ username: '', password: '', displayName: '', role: 'operator' });
                setPerms(ROLE_DEFAULTS.operator);
              })
            }
          >
            Create user
          </button>
        </div>
      </div>
    </Modal>
  );
};

interface GateProps {
  children: React.ReactNode;
  designerEdition: boolean;
}

export const AuthGate: React.FC<GateProps> = ({ children, designerEdition }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [firstRun, setFirstRun] = useState(false);
  const [defaultUser, setDefaultUser] = useState('admin');
  const [serverDown, setServerDown] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showAccount, setShowAccount] = useState(false);
  const [showUsers, setShowUsers] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const status = await api('/api/auth/status');
        if (cancelled) return;
        setFirstRun(!!status.firstRun);
        setDefaultUser(status.defaultAdminUsername || 'admin');
        if (token) {
          try {
            const me = await api('/api/auth/me', { token });
            if (!cancelled) setUser(me.user);
          } catch {
            localStorage.removeItem(TOKEN_KEY);
            if (!cancelled) setToken(null);
          }
        }
      } catch {
        if (!cancelled) setServerDown(true);
      } finally {
        if (!cancelled) setChecking(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const logout = useCallback(() => {
    if (token) api('/api/auth/logout', { method: 'POST', token }).catch(() => {});
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    setPassword('');
  }, [token]);

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const data = await api('/api/auth/login', { method: 'POST', body: { username, password } });
      localStorage.setItem(TOKEN_KEY, data.token);
      setToken(data.token);
      setUser(data.user);
      setPassword('');
    } catch (err: any) {
      setError(err.message);
    }
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAdmin: user?.role === 'admin',
      can: (p) => !!user && (user.role === 'admin' || user.permissions.includes(p)),
      logout,
      openAccount: () => setShowAccount(true),
      openUsers: () => setShowUsers(true),
    }),
    [user, logout]
  );

  if (checking) {
    return <div className="h-screen w-screen bg-[#070b14] flex items-center justify-center text-slate-400 text-sm">Loading…</div>;
  }

  if (!user || !token) {
    return (
      <div className="h-screen w-screen bg-[#070b14] flex items-center justify-center p-4">
        <form onSubmit={login} className="w-full max-w-sm rounded-2xl bg-[#0f1626] border border-[#22314f] shadow-2xl p-6 space-y-3 text-slate-100">
          <div className="flex items-center gap-2 text-lg font-bold">
            <Lock className="w-5 h-5 text-sky-400" /> Studio GFX {designerEdition ? 'Designer ' : ''}Sign in
          </div>
          {firstRun && (
            <div className="text-xs text-sky-200 bg-sky-950/60 border border-sky-800/60 rounded-lg p-2.5">
              First-time setup: sign in with the default master administrator account (username{' '}
              <span className="font-mono">{defaultUser}</span>, with the default password set for this release). You can change the
              password after signing in.
            </div>
          )}
          {designerEdition && (
            <div className="text-xs text-amber-200 bg-amber-950/40 border border-amber-800/50 rounded-lg p-2.5">
              The Designer is restricted to administrators.
            </div>
          )}
          {serverDown && <p className="text-xs text-rose-400">The local server is not reachable.</p>}
          <input className={inputCls} placeholder="Username" autoFocus value={username} onChange={(e) => setUsername(e.target.value)} />
          <input className={inputCls} type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
          {error && <p className="text-xs text-rose-400">{error}</p>}
          <button type="submit" className={`${btnCls} w-full`}>Sign in</button>
        </form>
      </div>
    );
  }

  if (designerEdition && !value.can('designer')) {
    return (
      <div className="h-screen w-screen bg-[#070b14] flex items-center justify-center p-4">
        <div className="max-w-sm rounded-2xl bg-[#0f1626] border border-[#22314f] p-6 text-center text-slate-100 space-y-3">
          <Lock className="w-8 h-8 text-amber-400 mx-auto" />
          <h2 className="font-bold">Administrator access required</h2>
          <p className="text-sm text-slate-400">
            {user.displayName} does not have permission to use the Designer. Ask an administrator for access.
          </p>
          <button type="button" onClick={logout} className={btnCls}>Sign out</button>
        </div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
      {showAccount && (
        <Modal title="My account" onClose={() => setShowAccount(false)}>
          <p className="text-xs text-slate-400 mb-3">
            Signed in as <span className="font-mono">{user.username}</span> ({user.role})
          </p>
          <ChangePasswordForm
            token={token}
            onDone={(u) => {
              setUser(u);
              setShowAccount(false);
            }}
          />
        </Modal>
      )}
      {showUsers && value.isAdmin && <UserManager token={token} me={user} onClose={() => setShowUsers(false)} />}
    </AuthContext.Provider>
  );
};

export const AccountMenu: React.FC = () => {
  const { user, isAdmin, logout, openAccount, openUsers } = useAuth();
  if (!user) return null;
  return (
    <div className="flex items-center gap-1.5 shrink-0">
      <button
        type="button"
        onClick={openAccount}
        title="My account / change password"
        className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-[#22314f] bg-[#11192b] hover:bg-[#1a2540] text-xs font-semibold text-slate-200 cursor-pointer whitespace-nowrap"
      >
        <KeyRound className="w-3.5 h-3.5" />
        <span className="hidden xl:inline">{user.displayName}</span>
      </button>
      {isAdmin && (
        <button
          type="button"
          onClick={openUsers}
          title="Manage users & permissions"
          className="p-2 rounded-lg border border-[#22314f] bg-[#11192b] hover:bg-[#1a2540] text-slate-200 cursor-pointer"
        >
          <Users className="w-3.5 h-3.5" />
        </button>
      )}
      <button
        type="button"
        onClick={logout}
        title="Sign out"
        className="p-2 rounded-lg border border-[#22314f] bg-[#11192b] hover:bg-[#1a2540] text-slate-200 cursor-pointer"
      >
        <LogOut className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
