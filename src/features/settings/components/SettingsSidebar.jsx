import { memo } from 'react';
import variables from 'config/variables';

function SettingsSidebar({ activeCategory, onSelectCategory, categories }) {
  return (
    <aside className="settings-sidebar">
      <h3>{variables.getMessage('modals.main.navbar.settings')}</h3>
      <div className="sidebar-scroll">
        {categories.map((cat) => {
          const Icon = cat.icon;
          const isActive = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              className={`sidebar-item ${isActive ? 'active' : ''}`}
              onClick={() => onSelectCategory(cat.id)}
              aria-current={isActive ? 'page' : undefined}
              data-section-id={cat.id}
            >
              <Icon size={24} />
              <span>{variables.getMessage(cat.label)}</span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}

export default memo(SettingsSidebar);
