// Âm thanh thông báo thanh toán POS (Web Audio API native & Speech Synthesis)
class PosAudioNotifier {
  constructor() {
    this.ctx = null;
  }

  init() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
  }

  // Phát tiếng Ting-Ting 2 nốt trong trẻo của quầy thu ngân
  playChime() {
    try {
      this.init();
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }

      const now = this.ctx.currentTime;
      
      // Nốt 1 (Cao vừa - G5 / 784Hz)
      const osc1 = this.ctx.createOscillator();
      const gain1 = this.ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(783.99, now);
      gain1.gain.setValueAtTime(0, now);
      gain1.gain.linearRampToValueAtTime(0.4, now + 0.04);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc1.connect(gain1);
      gain1.connect(this.ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.35);

      // Nốt 2 (Cao thanh - C6 / 1046.5Hz)
      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(1046.50, now + 0.12);
      gain2.gain.setValueAtTime(0, now + 0.12);
      gain2.gain.linearRampToValueAtTime(0.5, now + 0.16);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      osc2.connect(gain2);
      gain2.connect(this.ctx.destination);
      osc2.start(now + 0.12);
      osc2.stop(now + 0.65);
    } catch (e) {
      console.error('Không thể phát âm thanh chime:', e);
    }
  }

  // Đọc thành tiếng thông báo thanh toán
  speakSuccess(amount) {
    this.playChime();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel(); // Dừng câu trước nếu có
        const formatted = new Intl.NumberFormat('vi-VN').format(amount);
        const utterance = new SpeechSynthesisUtterance(`Đã nhận thanh toán ${formatted} đồng`);
        utterance.lang = 'vi-VN';
        utterance.rate = 1.05;
        // Chờ 0.4s sau khi tiếng chime kêu để phát giọng nói
        setTimeout(() => {
          window.speechSynthesis.speak(utterance);
        }, 400);
      } catch (err) {
        console.warn('Speech synthesis không khả dụng:', err);
      }
    }
  }
}

export const posAudio = new PosAudioNotifier();
