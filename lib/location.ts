export function locationErrorMessage(code: number) {
  switch (code) {
    case 1: return '当前页面没有定位权限。请在普通浏览器打开 FitMate，并检查网站定位权限和 macOS 定位服务。';
    case 2: return '当前设备无法取得位置。请检查系统定位服务和网络，或直接输入城市、区名。';
    case 3: return '定位超时。可重试、直接输入城市和区名，或查看通用外卖建议。';
    default: return '定位未完成。你可以直接输入城市和区名。';
  }
}
