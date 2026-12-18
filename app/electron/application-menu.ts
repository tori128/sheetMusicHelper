import type { MenuItemConstructorOptions } from "electron";
import type { AppLanguage } from "./display-language.js";

const labels = {
  file: { ja: "ファイル(&F)", en: "&File", zh: "文件(&F)" },
  edit: { ja: "編集(&E)", en: "&Edit", zh: "编辑(&E)" },
  view: { ja: "表示(&V)", en: "&View", zh: "查看(&V)" },
  window: { ja: "ウィンドウ(&W)", en: "&Window", zh: "窗口(&W)" },
  quit: { ja: "終了", en: "Exit", zh: "退出" },
  undo: { ja: "元に戻す", en: "Undo", zh: "撤销" },
  redo: { ja: "やり直す", en: "Redo", zh: "重做" },
  cut: { ja: "切り取り", en: "Cut", zh: "剪切" },
  copy: { ja: "コピー", en: "Copy", zh: "复制" },
  paste: { ja: "貼り付け", en: "Paste", zh: "粘贴" },
  delete: { ja: "削除", en: "Delete", zh: "删除" },
  selectAll: { ja: "すべて選択", en: "Select All", zh: "全选" },
  reload: { ja: "再読み込み", en: "Reload", zh: "重新加载" },
  forceReload: { ja: "強制再読み込み", en: "Force Reload", zh: "强制重新加载" },
  toggleDevTools: {
    ja: "開発者ツールを切り替え",
    en: "Toggle Developer Tools",
    zh: "切换开发者工具",
  },
  resetZoom: { ja: "実際のサイズ", en: "Actual Size", zh: "实际大小" },
  zoomIn: { ja: "拡大", en: "Zoom In", zh: "放大" },
  zoomOut: { ja: "縮小", en: "Zoom Out", zh: "缩小" },
  togglefullscreen: {
    ja: "全画面表示を切り替え",
    en: "Toggle Full Screen",
    zh: "切换全屏",
  },
  minimize: { ja: "最小化", en: "Minimize", zh: "最小化" },
  zoom: { ja: "ウィンドウの拡大", en: "Zoom", zh: "缩放窗口" },
  close: { ja: "閉じる", en: "Close", zh: "关闭" },
} satisfies Record<string, Record<AppLanguage, string>>;

export function applicationMenuTemplate(
  language: AppLanguage,
  devTools: boolean,
): MenuItemConstructorOptions[] {
  const item = (
    role: keyof typeof labels & NonNullable<MenuItemConstructorOptions["role"]>,
  ): MenuItemConstructorOptions => ({ role, label: labels[role][language] });

  return [
    { label: labels.file[language], submenu: [item("quit")] },
    {
      label: labels.edit[language],
      submenu: [
        item("undo"),
        item("redo"),
        { type: "separator" },
        item("cut"),
        item("copy"),
        item("paste"),
        item("delete"),
        { type: "separator" },
        item("selectAll"),
      ],
    },
    {
      label: labels.view[language],
      submenu: [
        item("reload"),
        item("forceReload"),
        ...(devTools ? [item("toggleDevTools")] : []),
        { type: "separator" },
        item("resetZoom"),
        item("zoomIn"),
        item("zoomOut"),
        { type: "separator" },
        item("togglefullscreen"),
      ],
    },
    {
      label: labels.window[language],
      submenu: [item("minimize"), item("zoom"), item("close")],
    },
  ];
}
