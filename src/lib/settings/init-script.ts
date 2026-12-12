import { SETTINGS_STORAGE_KEY } from "@/lib/settings/schema"

/**
 * 描画前に、保存済みの設定を <html> の data 属性へ当てるスクリプト。
 * React が動き出す前に実行しないと、動きや文字の大きさが一瞬だけ初期値で表示されてしまうため、
 * root layout の <body> の先頭に、ふつうの <script> として置く。
 *
 * React やモジュールを読み込む前に動くため、schema.ts の関数は使えない。
 * 結果は documentAttributes() と同じになるように書き、init-script.test.ts で突き合わせる。
 * 値は許されたものだけを当て、読めない・壊れているときは何もしない。
 */
export const settingsInitScript = `(function () {
  try {
    var settings = JSON.parse(localStorage.getItem(${JSON.stringify(SETTINGS_STORAGE_KEY)}) || "null");
    if (!settings || typeof settings !== "object") return;
    var dataset = document.documentElement.dataset;
    if (settings.motion === "reduce" || settings.motion === "normal") dataset.motion = settings.motion;
    if (settings.codeSize === "sm" || settings.codeSize === "lg") dataset.codeSize = settings.codeSize;
    if (settings.codeWrap === true) dataset.codeWrap = "on";
  } catch (error) {}
})();`
