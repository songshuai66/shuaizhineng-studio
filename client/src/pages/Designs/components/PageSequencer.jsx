import { Button, Input, Segmented, Space, Empty } from 'antd';
import { PlusOutlined, UpOutlined, DownOutlined, DeleteOutlined, PictureOutlined, UnorderedListOutlined } from '@ant-design/icons';

const PageSequencer = ({ pages, onChange }) => {
  const addIntroPage = () => {
    const newPage = {
      type: 'intro',
      imageId: '',
      title: '新导览页',
      group: '其他',
    };
    onChange([...pages, newPage]);
  };

  const addProductList = () => {
    const newPage = {
      type: 'products',
      groupBy: 'room',
    };
    onChange([...pages, newPage]);
  };

  const updatePage = (idx, field, value) => {
    const updated = [...pages];
    updated[idx] = { ...updated[idx], [field]: value };
    onChange(updated);
  };

  const removePage = (idx) => {
    onChange(pages.filter((_, i) => i !== idx));
  };

  const movePage = (idx, direction) => {
    const newIdx = idx + direction;
    if (newIdx < 0 || newIdx >= pages.length) return;
    const updated = [...pages];
    [updated[idx], updated[newIdx]] = [updated[newIdx], updated[idx]];
    onChange(updated);
  };

  return (
    <div data-dev="页面编排器 | page_sequencer">
      {pages.length === 0 ? (
        <Empty description="暂无导览页或产品列表，点击下方按钮添加" image={Empty.PRESENTED_IMAGE_SIMPLE} style={{ margin: '12px 0' }} />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {pages.map((page, idx) => (
            <div key={idx} style={{
              display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px',
              background: '#fafafa', borderRadius: 8, border: '1px solid #f0f0f0',
            }}>
              {/* Move buttons */}
              <Space size={0} direction="vertical">
                <Button type="text" size="small" icon={<UpOutlined />} disabled={idx === 0} onClick={() => movePage(idx, -1)} />
                <Button type="text" size="small" icon={<DownOutlined />} disabled={idx === pages.length - 1} onClick={() => movePage(idx, 1)} />
              </Space>

              {/* Type indicator */}
              <span style={{ fontSize: 18, flexShrink: 0 }}>
                {page.type === 'intro' ? <PictureOutlined /> : <UnorderedListOutlined />}
              </span>

              {/* Page content */}
              {page.type === 'intro' ? (
                <>
                  <Input size="small" value={page.title} onChange={e => updatePage(idx, 'title', e.target.value)}
                    placeholder="导览页标题" style={{ width: 120 }} />
                  <Input size="small" value={page.group} onChange={e => updatePage(idx, 'group', e.target.value)}
                    placeholder="分组名" style={{ width: 80 }} />
                </>
              ) : (
                <Segmented size="small" value={page.groupBy} onChange={v => updatePage(idx, 'groupBy', v)}
                  options={[
                    { label: '按房间', value: 'room' },
                    { label: '按分类', value: 'category' },
                    { label: '不分组', value: 'none' },
                  ]} />
              )}

              {/* Delete */}
              <Button type="text" size="small" danger icon={<DeleteOutlined />} onClick={() => removePage(idx)} />
            </div>
          ))}
        </div>
      )}

      <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
        <Button size="small" icon={<PictureOutlined />} onClick={addIntroPage}>插入导览页</Button>
        <Button size="small" icon={<UnorderedListOutlined />} onClick={addProductList}>插入产品列表</Button>
      </div>
    </div>
  );
};

export default PageSequencer;
