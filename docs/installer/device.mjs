// SPDX-License-Identifier: MIT
import {requestUsb} from '../link.mjs';
let id=0;
export class WebSerialTransport {
  static async request({boot=false}={}) {
    const host=window.K10Installer;
    // The page calls the chooser directly from the click. The radio session
    // is released before offering the installer exclusive ownership.
    if(!host.canOpen())throw Error('请先断开实时电台连接，再使用 USB 安装。');
    const link=await requestUsb(host.mode());
    if(!host.canOpen()){await link.close();throw Error('连接状态已变化，请重试。');}
    const owner=++id;
    const remove=event=>{
      if((link.device && event.device===link.device) || (link.port && (event.target===link.port || event.port===link.port)))
        window.dispatchEvent(new CustomEvent('disconnect',{detail:owner}));
    };
    const api=link.device?navigator.usb:navigator.serial;
    api.addEventListener?.('disconnect',remove);
    return {
      id:owner, kind:'serial', get opened(){return link.opened},
      read:()=>link.read(),
      async write(bytes){
        if(boot && link.device){
          for(let i=0;i<bytes.length;i+=64)await link.write(bytes.subarray(i,i+64));
        }else await link.write(bytes);
      },
      async close(){api.removeEventListener?.('disconnect',remove);return link.close();}
    };
  }
}
