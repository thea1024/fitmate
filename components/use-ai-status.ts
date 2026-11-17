'use client';
import {useEffect, useState} from 'react';

export type ClientAiStatus = { enabled: boolean; error?: string };

export function useAiStatus(endpoint: '/api/food' | '/api/plan' | '/api/equipment') {
  const [status, setStatus] = useState<ClientAiStatus>();
  useEffect(() => {
    const controller = new AbortController();
    fetch(endpoint, {signal:controller.signal, cache:'no-store'}).then(async response => {
      if (!response.ok) throw new Error('status unavailable');
      const body = await response.json();
      if (!controller.signal.aborted) setStatus({enabled:body.enabled === true, error:body.error});
    }).catch(() => {
      if (!controller.signal.aborted) setStatus({enabled:false,error:'无法检查 AI 配置，请刷新页面或检查本地服务。'});
    });
    return () => controller.abort();
  }, [endpoint]);
  return status;
}
