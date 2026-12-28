import { DestroyRef, inject } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';

import { resolveLocale } from './i18n/resolve-locale';
import { getAppVersion } from './lib/tauri/app';
import { getResolvedAppEnv, onAppEnvChanged, type ResolvedAppEnv } from './lib/tauri/env';
import {
  AppLocale,
  AppPlatform,
  type AppPlatform as AppPlatformId,
  AppTheme,
} from './types/appSettings';

const platform: AppPlatformId = /Mac/i.test(navigator.userAgent)
  ? AppPlatform.Mac
  : AppPlatform.Win;

/** 壳层环境：平台、版本；主题 / 语言直接投影到 DOM 与 Transloco（权威在 Rust `app-env-changed`）。 */
export const AppEnvStore = signalStore(
  { providedIn: 'root' },
  withState<{
    platform: AppPlatformId;
    version: string | null;
  }>({
    platform,
    version: null,
  }),
  withMethods((store) => {
    const transloco = inject(TranslocoService);

    const applyLocale = (locale: ResolvedAppEnv['locale']): void => {
      transloco.setActiveLang(locale);
      document.documentElement.lang = locale === AppLocale.Zh ? 'zh-CN' : 'en';
      document.documentElement.dataset['locale'] = locale;
    };

    const applyTheme = (theme: ResolvedAppEnv['theme']): void => {
      document.documentElement.dataset['theme'] = theme;
    };

    return {
      applyPlatform(platform: AppPlatformId): void {
        patchState(store, { platform });
        document.documentElement.dataset['platform'] = platform;
      },

      /** 应用壳层 resolved 快照：主题 / 语言投影到 DOM 与 Transloco */
      applyResolved(env: ResolvedAppEnv): void {
        applyTheme(env.theme);
        applyLocale(env.locale);
      },

      /** 读取应用版本号；已读或失败时不重复请求 */
      async loadVersion(): Promise<string | null> {
        const loaded = store.version();
        if (loaded !== null) {
          return loaded;
        }
        try {
          const version = await getAppVersion();
          patchState(store, { version });
          return version;
        } catch {
          return null;
        }
      },
    };
  }),
  withHooks({
    onInit(store) {
      const destroyRef = inject(DestroyRef);
      store.applyPlatform(store.platform());
      store.applyResolved({
        theme: AppTheme.Mocha,
        locale: resolveLocale('system', navigator.language),
      });

      async function syncFromRust(): Promise<void> {
        void getResolvedAppEnv().then((env) => store.applyResolved(env));
        const unlisten = await onAppEnvChanged((env) => store.applyResolved(env));
        destroyRef.onDestroy(unlisten);
      }

      void syncFromRust();
      void store.loadVersion();
    },
  }),
);
