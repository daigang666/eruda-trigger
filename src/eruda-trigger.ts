import type { ActivationChannel, ErudaTriggerOptions, ErudaDebugAPI } from './types';

/**
 * @description 默认配置
 */
const DEFAULT_OPTIONS: Required<ErudaTriggerOptions> = {
  queryKeys: ['debug_eruda', 'eruda'],
  storageKey: 'ERUDA_ENABLED',
  tapWindowMs: 2000,
  tapTargetCount: 5,
  hotzoneWidthRatio: 0.35,
  hotzoneHeightRatio: 0.75,
  globalApiName: 'ErudaDebug',
  enableShortcut: true,
  enableGesture: true,
};

/**
 * @description 真值集合
 */
const TRUTHY_VALUES = new Set(['1', 'true', 'yes', 'on']);

/**
 * @description eruda触发器类
 */
export class ErudaTrigger {
  private options: Required<ErudaTriggerOptions>;
  private tapHistory: number[] = [];
  private initDone = false;
  private loadingPromise: Promise<void> | null = null;
  private initialized = false;

  constructor(options?: ErudaTriggerOptions) {
    this.options = { ...DEFAULT_OPTIONS, ...options };
  }

  /**
   * @description 判断是否在多点触发区域内
   */
  private isInHotZone(clientX: number, clientY: number): boolean {
    const { innerWidth, innerHeight } = window;
    const thresholdX = innerWidth * this.options.hotzoneWidthRatio;
    const thresholdY = innerHeight * this.options.hotzoneHeightRatio;
    return clientX <= thresholdX && clientY >= thresholdY;
  }

  /**
   * @description 判断触控是否可用
   */
  private isTouchCapable(): boolean {
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  }

  /**
   * @description 读取URL参数中的调试标记
   */
  private shouldEnableFromQuery(): boolean {
    const searchParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));

    const isTruthy = (value: string | null): boolean => {
      if (value === null || value === '') return true;
      return TRUTHY_VALUES.has(value.toLowerCase());
    };

    const matchParams = (params: URLSearchParams): boolean =>
      this.options.queryKeys.some((key) => params.has(key) && isTruthy(params.get(key)));

    return matchParams(searchParams) || matchParams(hashParams);
  }

  /**
   * @description 读取会话存储中的调试标记
   */
  private shouldEnableFromStorage(): boolean {
    try {
      return sessionStorage.getItem(this.options.storageKey) === '1';
    } catch (error) {
      window.console?.warn?.('sessionStorage is unavailable, skip persisted eruda flag', error);
      return false;
    }
  }

  /**
   * @description 将激活状态写入会话存储
   */
  private persistActivationFlag(): void {
    try {
      sessionStorage.setItem(this.options.storageKey, '1');
    } catch (error) {
      window.console?.warn?.('sessionStorage is unavailable, skip persisting eruda flag', error);
    }
  }

  /**
   * @description 清理激活状态
   */
  private clearActivationFlag(): void {
    try {
      sessionStorage.removeItem(this.options.storageKey);
    } catch (error) {
      window.console?.warn?.('sessionStorage is unavailable, skip clearing eruda flag', error);
    }
  }

  /**
   * @description 按需加载并初始化eruda
   * @param {ActivationChannel} channel 触发来源
   */
  private async enableEruda(channel: ActivationChannel): Promise<void> {
    if (this.initialized) {
      return;
    }

    if (!this.loadingPromise) {
      this.loadingPromise = import('eruda')
        .then(({ default: eruda }) => {
          eruda.init();
          this.initialized = true;
          this.persistActivationFlag();
          window.console?.info?.(`[eruda] activated via ${channel}`);
        })
        .catch((error) => {
          window.console?.error?.('Failed to bootstrap eruda', error);
          this.loadingPromise = null;
        });
    }

    return this.loadingPromise;
  }

  /**
   * @description 销毁eruda实例
   */
  private destroyEruda(): void {
    if (!this.initialized) return;

    import('eruda')
      .then(({ default: eruda }) => {
        eruda.destroy();
        this.initialized = false;
        this.loadingPromise = null;
        this.clearActivationFlag();
      })
      .catch(() => {
        // 忽略销毁时的错误
      });
  }

  /**
   * @description 处理键盘快捷键（Ctrl/Command + Alt + E）触发
   */
  private handleKeydown = (event: KeyboardEvent): void => {
    const isModifierPressed = event.altKey && (event.ctrlKey || event.metaKey);
    if (!isModifierPressed || event.code !== 'KeyE') return;
    event.preventDefault();
    void this.enableEruda('shortcut');
  };

  /**
   * @description 记录多次点击事件并判断是否满足触发条件
   */
  private handleTouchStart = (event: TouchEvent): void => {
    const touchPoint = event.changedTouches[0] ?? event.touches[0];
    if (!touchPoint) return;

    if (!this.isInHotZone(touchPoint.clientX, touchPoint.clientY)) {
      this.tapHistory = [];
      return;
    }

    const now = Date.now();
    this.tapHistory = this.tapHistory.filter(
      (timestamp) => now - timestamp <= this.options.tapWindowMs
    );
    this.tapHistory.push(now);

    if (this.tapHistory.length >= this.options.tapTargetCount) {
      this.tapHistory = [];
      void this.enableEruda('gesture');
    }
  };

  /**
   * @description 注册Window级别的手动调试接口
   */
  private registerWindowBridge(): void {
    const api: ErudaDebugAPI = {
      open: async () => {
        await this.enableEruda('api');
      },
      close: () => this.destroyEruda(),
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (window as any)[this.options.globalApiName] = api;
  }

  /**
   * @description 初始化eruda触发器
   */
  public async init(): Promise<void> {
    if (typeof window === 'undefined' || this.initDone) return;

    this.initDone = true;
    this.registerWindowBridge();

    // 检查URL参数或sessionStorage，await确保eruda加载完成后再继续
    if (this.shouldEnableFromQuery()) {
      await this.enableEruda('query');
    } else if (this.shouldEnableFromStorage()) {
      await this.enableEruda('storage');
    }

    // 注册键盘快捷键
    if (this.options.enableShortcut) {
      window.addEventListener('keydown', this.handleKeydown);
    }

    // 注册触摸手势
    if (this.options.enableGesture && this.isTouchCapable()) {
      window.addEventListener('touchstart', this.handleTouchStart, { passive: true });
    }
  }

  /**
   * @description 手动打开eruda
   */
  public async open(): Promise<void> {
    await this.enableEruda('api');
  }

  /**
   * @description 手动关闭eruda
   */
  public close(): void {
    this.destroyEruda();
  }
}

/**
 * @description 创建并初始化eruda触发器（便捷函数）
 * @param {ErudaTriggerOptions} options 配置选项
 * @returns {Promise<ErudaTrigger>} 当存在调试标记时，会等待eruda加载完成后再resolve
 */
export async function initErudaTrigger(options?: ErudaTriggerOptions): Promise<ErudaTrigger> {
  const trigger = new ErudaTrigger(options);
  await trigger.init();
  return trigger;
}
