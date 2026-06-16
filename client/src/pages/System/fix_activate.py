path = r"F:\shuaizhineng\xiangmu\qianduan\src\pages\System\LicenseActivation.jsx"
with open(path, "r", encoding="utf-8") as f:
    content = f.read()

# Add useNavigate import
content = content.replace(
    'import { KeyOutlined, CheckCircleOutlined, CloseCircleOutlined, InfoCircleOutlined, CopyOutlined, ReloadOutlined } from "@ant-design/icons";',
    'import { KeyOutlined, CheckCircleOutlined, CloseCircleOutlined, InfoCircleOutlined, CopyOutlined, ReloadOutlined, LogoutOutlined } from "@ant-design/icons";'
)

# Add useNavigate hook and backToLogin handler
content = content.replace(
    "import React, { useState, useEffect } from 'react';",
    "import React, { useState, useEffect } from 'react';\nimport { useNavigate } from 'react-router-dom';"
)

# Add Space to antd import
content = content.replace(
    "import { Card, Form, Input, Button, Tag, Table, Modal, message, Descriptions, Typography, Steps, Alert, Spin } from 'antd';",
    "import { Card, Form, Input, Button, Tag, Table, Modal, message, Descriptions, Typography, Steps, Alert, Spin, Space } from 'antd';"
)

# Add navigate and handler after pagination state
old_state = "  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });"
new_state = old_state + "\n  const navigate = useNavigate();\n\n  const handleBackToLogin = () => {\n    localStorage.clear();\n    navigate('/login', { replace: true });\n  };"
content = content.replace(old_state, new_state)

# Replace the title section to add the back button
old_title = '      <Title level={4}><KeyOutlined /> \u8bb8\u53ef\u8bc1\u6fc0\u6d3b</Title>'
new_title = '      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>\n        <Title level={4} style={{ margin: 0 }}><KeyOutlined /> \u8bb8\u53ef\u8bc1\u6fc0\u6d3b</Title>\n        <Button icon={<LogoutOutlined />} onClick={handleBackToLogin}>\u8fd4\u56de\u767b\u5f55</Button>\n      </div>'
content = content.replace(old_title, new_title)

with open(path, "w", encoding="utf-8") as f:
    f.write(content)
print("OK")
