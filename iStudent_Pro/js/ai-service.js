/**
 * iStudent Pro — Centralized Intelligence Service (Gateway Connector)
 * =================================================================
 * Communicates with the local server.js gateway.
 * Handles automatic context injection and professional quota management.
 */

const GATEWAY_URL = 'http://localhost:5000/api/ai';

export const AI_SERVICE = {
  /**
   * General Chat Completion
   */
  async chat(messages, userContext) {
    try {
      const response = await fetch(`${GATEWAY_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages, user_context: userContext })
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        if (response.status === 429 || errData.error_type === "capacity_reached") {
          triggerQuotaModal();
          throw new Error("CAPACITY_REACHED");
        }
        throw new Error(errData.message || "Protocol Error");
      }

      const data = await response.json();
      return data.content;
    } catch (err) {
      if (err.message === "CAPACITY_REACHED") throw err;
      console.error("AI Service Error:", err);
      throw err;
    }
  },

  /**
   * Roadmap Generation
   */
  async generateRoadmap(goal, level, interests) {
    try {
      const response = await fetch(`${GATEWAY_URL}/roadmap`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ goal, current_level: level, interests })
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        if (response.status === 429) triggerQuotaModal();
        throw new Error(errData.message || "Failed to generate roadmap.");
      }

      return await response.json();
    } catch (err) {
      console.error("Roadmap Sync Error:", err);
      throw err;
    }
  },

  /**
   * Analysis
   */
  async analyzeSkills(skillData) {
    try {
      const response = await fetch(`${GATEWAY_URL}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ skill_data: skillData })
      });

      return await response.json();
    } catch (err) {
      console.error("Analysis Sync Error:", err);
      return { analysis: "Unable to process neural patterns at this time." };
    }
  }
};

/**
 * Professional Quota Management UI
 */
function triggerQuotaModal() {
  // Check if modal already exists
  if (document.getElementById('quotaModal')) return;

  const modal = document.createElement('div');
  modal.id = 'quotaModal';
  modal.style = `
    position: fixed; top: 0; left: 0; width: 100%; height: 100%;
    background: rgba(0,0,0,0.85); backdrop-filter: blur(10px);
    display: flex; align-items: center; justify-content: center; z-index: 10000;
    animation: fadeIn 0.3s ease;
  `;

  modal.innerHTML = `
    <div style="
      background: #0d0d15; border: 1px solid var(--accent, #A78BFA); border-radius: 24px;
      padding: 40px; width: 450px; text-align: center; box-shadow: 0 0 50px rgba(167, 139, 250, 0.2);
    ">
      <div style="font-size: 50px; margin-bottom: 20px;">⚡</div>
      <h2 style="color: #fff; font-family: 'Sora', sans-serif; font-size: 24px; margin-bottom: 16px;">AI Capacity Reached</h2>
      <p style="color: #888; line-height: 1.6; margin-bottom: 32px; font-size: 15px;">
        Our AI systems are currently experiencing very high demand. Please try again shortly or contact support for assistance.
      </p>
      <div style="display: flex; flex-direction: column; gap: 12px;">
        <button id="retryQuota" style="padding: 14px; background: var(--gradient-blue, #A78BFA); color: #000; border: none; border-radius: 12px; font-weight: 800; cursor: pointer;">Retry Connection</button>
        <button id="supportQuota" style="padding: 14px; background: rgba(255,255,255,0.03); color: #fff; border: 1px solid rgba(255,255,255,0.1); border-radius: 12px; cursor: pointer;">Contact Support</button>
        <button id="closeQuota" style="margin-top: 10px; background: none; border: none; color: #444; font-size: 13px; cursor: pointer; text-decoration: underline;">Close</button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  document.getElementById('closeQuota').onclick = () => modal.remove();
  document.getElementById('retryQuota').onclick = () => {
    modal.remove();
    // In a real app, this might re-trigger the last failed request.
    // For now, we just close and let the user try again.
  };
  document.getElementById('supportQuota').onclick = () => {
    window.location.href = 'mailto:support@istudent.pro';
  };
}

// Add CSS animation
const style = document.createElement('style');
style.innerHTML = `@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }`;
document.head.appendChild(style);
