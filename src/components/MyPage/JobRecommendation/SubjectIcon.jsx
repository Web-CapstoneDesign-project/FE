import { Icon } from '@iconify/react';

const ICON_MAP = {
    ds: { color: 'var(--accent)', icon: 'lucide:git-branch', bgColor: 'var(--accent-muted)' },
    db: { color: 'var(--accent)', icon: 'lucide:database', bgColor: 'var(--accent-muted)' },
    os: { color: 'var(--accent)', icon: 'lucide:cpu', bgColor: 'var(--accent-muted)' },
    api_integration: { color: 'var(--brand-orange)', icon: 'lucide:plug', bgColor: 'rgba(255, 159, 26, 0.16)' },
    js_scss: { color: 'var(--brand-orange)', icon: 'lucide:file-code-2', bgColor: 'rgba(255, 159, 26, 0.16)' },
    react_state_hooks: { color: 'var(--accent)', icon: 'lucide:atom', bgColor: 'var(--accent-muted)' },
    api_and_network: { color: '#38bdf8', icon: 'lucide:network', bgColor: 'rgba(56, 189, 248, 0.14)' },
    db_and_data: { color: '#38bdf8', icon: 'lucide:server', bgColor: 'rgba(56, 189, 248, 0.14)' },
    architecture_and_infra: { color: '#a78bfa', icon: 'lucide:building-2', bgColor: 'rgba(167, 139, 250, 0.14)' },
};

const SubjectIcon = ({ type }) => {
    const { color, icon, bgColor } = ICON_MAP[type] || {
        color: 'var(--text-tertiary)',
        icon: 'lucide:book-open',
        bgColor: 'var(--btn-bg)',
    };

    return (
        <div className="subject-icon-box" style={{ backgroundColor: bgColor, color }}>
            <Icon icon={icon} width={24} height={24} />
        </div>
    );
};

export default SubjectIcon;
