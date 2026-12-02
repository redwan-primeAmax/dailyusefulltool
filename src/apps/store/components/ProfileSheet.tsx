import { useEffect, useMemo, useState } from 'react';
import { ChevronRight, Pencil, Settings } from 'lucide-react';
import { Modal } from '../../../components/Modal';
import { CustomButton } from '../../../components/CustomButton';
import { TextField } from '../../../components/ui/controls';
import { AppIcon } from '../../../components/ui/AppIcon';
import type { AppId, AppManifest } from '../../../types';
import { cn } from '../../../utils/cn';
import { AVATAR_EMOJIS, getValidAvatarEmojis } from '../storeModel';

export interface ProfileSheetProps {
  open: boolean;
  onClose: () => void;
  name: string;
  avatar: string;
  onSave: (name: string, avatar: string) => void;
  catalog: AppManifest[];
  isInstalled: Set<AppId>;
  onLaunch: (id: AppId) => void;
  onUninstall: (id: AppId) => void;
  onOpenSettings: () => void;
}

/**
 * Profile & installed-apps management sheet.
 * Syncs draft inputs on open and renders 12 verified unique avatar emojis.
 */
export function ProfileSheet({
  open,
  onClose,
  name,
  avatar,
  onSave,
  catalog,
  isInstalled,
  onLaunch,
  onUninstall,
  onOpenSettings,
}: ProfileSheetProps) {
  const [draftName, setDraftName] = useState(name);
  const [draftAvatar, setDraftAvatar] = useState(avatar);
  const [urlMode, setUrlMode] = useState(false);

  useEffect(() => {
    if (open) {
      setDraftName(name);
      setDraftAvatar(avatar);
      setUrlMode(avatar.startsWith('http'));
    }
  }, [open, name, avatar]);

  const emojis = useMemo(() => getValidAvatarEmojis(AVATAR_EMOJIS), []);
  const installedCatalog = useMemo(
    () => catalog.filter((a) => isInstalled.has(a.id)),
    [catalog, isInstalled],
  );

  const handleSave = () => {
    onSave(draftName.trim() || 'You', draftAvatar.trim() || '🙂');
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      sheet
      title="Account & apps"
      description="Manage your profile and installed mini-apps"
    >
      <div className="max-h-[72dvh] space-y-5 overflow-y-auto no-scrollbar pr-0.5">
        {/* Profile identity */}
        <div className="flex items-center gap-4">
          <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-full border border-hairline bg-surface3 text-[28px]">
            {draftAvatar.startsWith('http') ? (
              <img
                src={draftAvatar}
                alt="Profile avatar preview"
                referrerPolicy="no-referrer"
                className="size-full object-cover"
              />
            ) : (
              <span aria-hidden="true">{draftAvatar || '🙂'}</span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <TextField
              label="Display name"
              value={draftName}
              placeholder="Your name"
              onChange={setDraftName}
            />
          </div>
        </div>

        {/* Avatar picker */}
        <div>
          <div className="mb-2.5 flex items-center justify-between">
            <p className="text-[12px] font-semibold text-ink2">Choose avatar</p>
            <button
              type="button"
              onClick={() => setUrlMode((m) => !m)}
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-accent hover:underline"
            >
              <Pencil className="size-3" aria-hidden="true" />
              {urlMode ? 'Pick emoji' : 'Use image URL'}
            </button>
          </div>

          {urlMode ? (
            <TextField
              label="Image URL"
              value={draftAvatar.startsWith('http') ? draftAvatar : ''}
              placeholder="https://example.com/avatar.png"
              onChange={setDraftAvatar}
            />
          ) : (
            <div className="grid grid-cols-6 gap-2" role="radiogroup" aria-label="Avatar emojis">
              {emojis.map((emoji) => {
                const active = draftAvatar === emoji;
                return (
                  <button
                    key={emoji}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    aria-label={`Select avatar ${emoji}`}
                    onClick={() => setDraftAvatar(emoji)}
                    className={cn(
                      'tap grid aspect-square min-h-[44px] place-items-center rounded-2xl text-[20px] transition-all focus-visible:outline-2 focus-visible:outline-accent',
                      active
                        ? 'bg-accent text-white ring-2 ring-accent/40 scale-[1.04]'
                        : 'bg-surface3/70 hover:bg-surface3',
                    )}
                  >
                    <span aria-hidden="true">{emoji}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <CustomButton fullWidth onClick={handleSave}>
          Save profile
        </CustomButton>

        {/* Quick Store Settings shortcut */}
        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenSettings();
          }}
          className="tap flex w-full items-center justify-between rounded-2xl border border-hairline bg-surface3/50 px-4 py-3 text-left transition-colors hover:bg-surface3"
        >
          <span className="flex items-center gap-3">
            <Settings className="size-4 text-ink2" aria-hidden="true" />
            <span className="text-[13.5px] font-semibold text-ink">Store settings & storage</span>
          </span>
          <ChevronRight className="size-4 text-ink3" aria-hidden="true" />
        </button>

        {/* Installed apps list */}
        <div>
          <div className="mb-2.5 flex items-center justify-between">
            <p className="text-[13px] font-bold text-ink">Installed apps</p>
            <span className="text-[12px] font-medium text-ink3 tabular-nums">
              {installedCatalog.length} {installedCatalog.length === 1 ? 'app' : 'apps'}
            </span>
          </div>

          <div className="max-h-56 divide-y divide-hairline overflow-y-auto rounded-2xl border border-hairline bg-surface3/30 no-scrollbar">
            {installedCatalog.map((app) => (
              <div key={app.id} className="flex items-center gap-3 px-3 py-2.5">
                <AppIcon icon={app.icon} gradient={app.gradient} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-semibold text-ink">{app.name}</p>
                  <p className="text-[11.5px] text-ink3 tabular-nums">
                    v{app.version} · {app.sizeMb} MB
                  </p>
                </div>
                {app.core ? (
                  <span className="text-[11.5px] font-medium text-ink3">System</span>
                ) : (
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onLaunch(app.id);
                      }}
                      aria-label={`Open ${app.name}`}
                      className="tap rounded-lg bg-accentsoft px-2.5 py-1.5 text-[11.5px] font-semibold text-accent"
                    >
                      Open
                    </button>
                    <button
                      type="button"
                      onClick={() => onUninstall(app.id)}
                      aria-label={`Remove ${app.name}`}
                      className="tap rounded-lg px-2 py-1.5 text-[11.5px] font-semibold text-red-400 hover:bg-red-500/10"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}
