import React, { useState, useEffect } from 'react';
import { Modal, Steps, Button } from 'antd';
import { LoadingOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import useScraperStore from '../../../stores/scraperStore';

const STEP_LABELS = ['打开页面', '提取信息', '规格图片', '下载图片', 'AI 分析', '完成'];

function progressToStep(progress) {
  const map = { opening: 0, extracting: 1, variants: 2, images: 3, done: 5 };
  return map[progress] ?? 0;
}

function ElapsedTimer({ since }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const tick = () => setElapsed(Math.floor((Date.now() - since) / 1000));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [since]);
  const m = Math.floor(elapsed / 60);
  const s = elapsed % 60;
  return <span>{m}:{String(s).padStart(2, '0')}</span>;
}

export default function ScrapeProgressModal() {
  const { tasks, modalOpen, activeTaskId, closeModal, removeTask } = useScraperStore();
  const navigate = useNavigate();

  const taskList = Object.values(tasks);
  const task = taskList.find(t => t.taskId === activeTaskId) || taskList[taskList.length - 1];
  const [taskTab, setTaskTab] = useState(null);

  useEffect(() => {
    if (!activeTaskId && taskList.length > 0) {
      setTaskTab(taskList[taskList.length - 1].taskId);
    } else {
      setTaskTab(activeTaskId);
    }
  }, [activeTaskId, taskList.length]);

  const active = taskList.find(t => t.taskId === taskTab) || task;

  if (!active) return null;

  const currentStep = progressToStep(active.progress);
  const isDone = active.status === 'done';
  const isError = active.status === 'error';

  const stepsItems = STEP_LABELS.map((label, i) => {
    if (isError && i === currentStep) return { title: label, status: 'error' };
    if (i < currentStep || isDone) return { title: label, status: 'finish' };
    if (i === currentStep) return { title: label, status: 'process' };
    return { title: label, status: 'wait' };
  });

  const handleView = () => {
    navigate('/products/form', { state: { scrapeResult: active.result } });
    removeTask(active.taskId);
    closeModal();
  };

  return (
    <Modal
      title="抓取进度"
      open={modalOpen}
      onCancel={closeModal}
      width={480}
      footer={
        isDone
          ? <Button type="primary" onClick={handleView}>查看商品</Button>
          : <Button onClick={closeModal}>后台运行</Button>
      }
      destroyOnHidden
    >
      {/* 多任务切换 */}
      {taskList.length > 1 && (
        <div style={{ display: 'flex', gap: 6, marginBottom: 16, flexWrap: 'wrap' }}>
          {taskList.map(t => (
            <Button
              key={t.taskId}
              size="small"
              type={t.taskId === taskTab ? 'primary' : 'default'}
              onClick={() => setTaskTab(t.taskId)}
              style={{ borderRadius: 6, fontSize: 12 }}
            >
              {(() => { try { return new URL(t.url).hostname; } catch { return t.url || '...'; } })()}
            </Button>
          ))}
        </div>
      )}

      {/* 阶段图标 + 描述 */}
      <div style={{ textAlign: 'center', marginBottom: 20 }}>
        <div style={{ fontSize: 40, marginBottom: 8 }}>
          {isError ? '❌' : isDone ? '✅' : <LoadingOutlined style={{ color: '#1677ff' }} />}
        </div>
        <div style={{ fontSize: 15, fontWeight: 600, color: '#1d1d1f' }}>
          {isError ? '抓取失败' : isDone ? '抓取完成' : active.progressDetail || '准备中...'}
        </div>
        {!isDone && !isError && (
          <div style={{ fontSize: 12, color: '#86868b', marginTop: 4 }}>
            已用 <ElapsedTimer since={active.createdAt || Date.now()} />
          </div>
        )}
        <div style={{ fontSize: 12, color: '#bbb', marginTop: 2 }}>
          {(() => { try { return new URL(active.url).hostname; } catch { return active.url || ''; } })()}
        </div>
      </div>

      {/* 步骤条 */}
      <Steps
        current={isDone ? STEP_LABELS.length : currentStep}
        status={isError ? 'error' : isDone ? 'finish' : 'process'}
        size="small"
        direction="vertical"
        items={stepsItems}
        style={{ marginBottom: 16 }}
      />

      {/* 图片下载计数 */}
      {active.progress === 'images' && active.progressDetail && (
        <div style={{ textAlign: 'center', fontSize: 13, color: '#86868b' }}>
          {active.progressDetail}
        </div>
      )}

      {/* 错误信息 */}
      {isError && (
        <div style={{ textAlign: 'center', color: '#ff4d4f', fontSize: 13, marginTop: 8 }}>
          {active.error || '未知错误'}
        </div>
      )}
    </Modal>
  );
}
