// client/src/hooks/useSubscription.js
import { useState, useEffect, useCallback } from 'react';
import request from '../../utils/request';

export function useSubscription() {
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchStatus = useCallback(async (tenantId) => {
    if (!tenantId) {
      setSubscription({ activated: false });
      setLoading(false);
      return;
    }
    try {
      const res = await request.get(`/license/status?tenant_id=${tenantId}`);
      setSubscription(res.data);
    } catch (err) {
      setError(err);
      setSubscription({ activated: false });
    } finally {
      setLoading(false);
    }
  }, []);

  const activate = useCallback(async (licenseKey, tenantId) => {
    const res = await request.post('/license/activate', {
      license_key: licenseKey,
      tenant_id: tenantId,
    });
    if (res.code === 200) {
      setSubscription(res.data);
    }
    return res;
  }, []);

  return { subscription, loading, error, fetchStatus, activate };
}
