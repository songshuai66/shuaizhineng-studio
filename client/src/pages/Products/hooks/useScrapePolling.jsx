import { useEffect, useRef } from 'react';
import { notification } from 'antd';
import { useNavigate } from 'react-router-dom';
import useScraperStore from '../../../stores/scraperStore';
import request from '../../../utils/request';

export default function useScrapePolling() {
  const { tasks, addTask, updateTask, removeTask } = useScraperStore();
  const navigate = useNavigate();
  const notifiedRef = useRef(new Set());

  useEffect(() => {
    const interval = setInterval(async () => {
      const processingTasks = Object.values(tasks).filter(t => t.status === 'processing');
      for (const task of processingTasks) {
        try {
          const res = await request.get(`/products/scrape/${task.taskId}`);
          const data = res.data || res;
          updateTask(task.taskId, {
            status: data.status,
            progress: data.progress,
            progressDetail: data.progressDetail,
            result: data.result,
          });

          if (data.status === 'done' && !notifiedRef.current.has(task.taskId)) {
            notifiedRef.current.add(task.taskId);
            notification.success({
              message: '商品导入完成',
              description: `商品「${data.result?.name || '未知'}」已抓取完成，点击查看`,
              duration: 0,
              btn: (
                <button
                  onClick={() => {
                    navigate('/products/new', { state: { scrapeResult: data.result } });
                    notification.destroy(task.taskId);
                    removeTask(task.taskId);
                  }}
                  style={{ border: 'none', background: '#1677ff', color: '#fff', padding: '4px 12px', borderRadius: 4, cursor: 'pointer' }}
                >
                  查看
                </button>
              ),
              key: task.taskId,
            });
          }

          if (data.status === 'error' && !notifiedRef.current.has(task.taskId)) {
            notifiedRef.current.add(task.taskId);
            notification.error({
              message: '商品导入失败',
              description: data.error || '抓取失败，请检查链接后重试',
              duration: 5,
              key: task.taskId,
            });
            setTimeout(() => removeTask(task.taskId), 5000);
          }
        } catch {
          // 轮询失败静默跳过
        }
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [tasks, updateTask, removeTask, navigate]);

  return { addTask };
}
