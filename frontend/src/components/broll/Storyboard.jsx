import React, { useState } from 'react';
import { AlignLeft, Plus, Trash2, Edit2, Check, Clock, Search } from 'lucide-react';

export default function Storyboard({ scenes, activeSceneIndex, onSelectScene, onUpdateScene, onAddScene, onDeleteScene }) {
  const [editingIndex, setEditingIndex] = useState(null);
  const [editForm, setEditForm] = useState({ start_time: 0, end_time: 0, text: '', search_query: '' });

  const startEditing = (index, scene) => {
    setEditingIndex(index);
    setEditForm({
      start_time: scene.start_time,
      end_time: scene.end_time,
      text: scene.text,
      search_query: scene.search_query,
    });
  };

  const saveEdit = (index) => {
    onUpdateScene(index, {
      ...scenes[index],
      start_time: parseFloat(editForm.start_time),
      end_time: parseFloat(editForm.end_time),
      text: editForm.text,
      search_query: editForm.search_query,
    });
    setEditingIndex(null);
  };

  const handleAddField = () => {
    const lastScene = scenes[scenes.length - 1];
    const newStart = lastScene ? lastScene.end_time : 0;
    const newEnd = newStart + 5;
    
    onAddScene({
      scene_number: scenes.length + 1,
      start_time: newStart,
      end_time: newEnd,
      text: 'New scene voiceover text...',
      search_query: 'nature, landscape, cinematic',
      description: 'Custom B-roll scene',
      broll: null
    });
  };

  return (
    <div className="glass-panel" style={{ padding: '20px', height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <AlignLeft className="text-primary" size={20} /> timed Storyboard
        </h3>
        <button 
          className="btn btn-secondary flex-center" 
          style={{ padding: '6px 12px', fontSize: '0.8rem' }}
          onClick={handleAddField}
        >
          <Plus size={14} /> Add Scene
        </button>
      </div>

      <div style={{ flexGrow: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {scenes.length > 0 ? (
          scenes.map((scene, index) => {
            const isActive = activeSceneIndex === index;
            const isEditing = editingIndex === index;
            
            return (
              <div 
                key={index} 
                className={`scene-item glass-card ${isActive ? 'active' : ''}`}
                onClick={() => !isEditing && onSelectScene(index)}
              >
                {isEditing ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }} onClick={(e) => e.stopPropagation()}>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <div className="form-group" style={{ margin: 0, flex: 1 }}>
                        <label style={{ fontSize: '0.7rem' }}>Start (s)</label>
                        <input
                          type="number"
                          step="0.1"
                          className="form-control"
                          style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                          value={editForm.start_time}
                          onChange={(e) => setEditForm({ ...editForm, start_time: e.target.value })}
                        />
                      </div>
                      <div className="form-group" style={{ margin: 0, flex: 1 }}>
                        <label style={{ fontSize: '0.7rem' }}>End (s)</label>
                        <input
                          type="number"
                          step="0.1"
                          className="form-control"
                          style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                          value={editForm.end_time}
                          onChange={(e) => setEditForm({ ...editForm, end_time: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="form-group" style={{ margin: 0 }}>
                      <label style={{ fontSize: '0.7rem' }}>Voiceover / Subtitle Text</label>
                      <textarea
                        className="form-control"
                        style={{ padding: '6px 10px', fontSize: '0.8rem', minHeight: '60px' }}
                        value={editForm.text}
                        onChange={(e) => setEditForm({ ...editForm, text: e.target.value })}
                      />
                    </div>

                    <div className="form-group" style={{ margin: 0 }}>
                      <label style={{ fontSize: '0.7rem' }}>B-Roll Search Query</label>
                      <input
                        type="text"
                        className="form-control"
                        style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                        value={editForm.search_query}
                        onChange={(e) => setEditForm({ ...editForm, search_query: e.target.value })}
                      />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
                      <button className="btn btn-primary flex-center" style={{ padding: '6px 10px', fontSize: '0.75rem' }} onClick={() => saveEdit(index)}>
                        <Check size={12} /> Save
                      </button>
                      <button className="btn btn-secondary" style={{ padding: '6px 10px', fontSize: '0.75rem' }} onClick={() => setEditingIndex(null)}>
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="scene-item-header">
                      <span className="scene-badge">Scene {scene.scene_number || index + 1}</span>
                      <span className="scene-time flex-center gap-sm">
                        <Clock size={12} />
                        {scene.start_time.toFixed(1)}s - {scene.end_time.toFixed(1)}s
                      </span>
                    </div>

                    <p className="scene-text">{scene.text}</p>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div className="scene-query-badge">
                        <Search size={10} />
                        {scene.search_query}
                      </div>
                      
                      <div style={{ display: 'flex', gap: '4px' }} onClick={(e) => e.stopPropagation()}>
                        <button 
                          className="btn-icon" 
                          style={{ width: '26px', height: '26px' }}
                          title="Edit scene settings"
                          onClick={() => startEditing(index, scene)}
                        >
                          <Edit2 size={12} />
                        </button>
                        <button 
                          className="btn-icon" 
                          style={{ width: '26px', height: '26px', color: 'var(--danger)' }}
                          title="Delete scene"
                          onClick={() => onDeleteScene(index)}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>

                    {/* B-roll assignment preview */}
                    {scene.broll ? (
                      <div className="scene-broll-preview" style={{ borderColor: 'var(--secondary-glow)' }}>
                        <img src={scene.broll.thumbnail} alt="B-roll" className="scene-broll-thumb" />
                        <div className="scene-broll-info">
                          {scene.broll.user} ({scene.broll.source})
                        </div>
                      </div>
                    ) : (
                      <div className="scene-broll-preview">
                        <div className="scene-broll-info" style={{ color: 'var(--text-muted)' }}>
                          No B-roll footage assigned.
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })
        ) : (
          <div className="empty-state" style={{ border: 'none' }}>
            <AlignLeft size={36} />
            <p style={{ fontWeight: 600, marginTop: '10px' }}>No scenes generated</p>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
              Input your script on the left to analyze and generate storyboard scenes.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
