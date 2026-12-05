
# HNM KitchenOS - Attendance & Camera Imou MCP Integration Service
import json
from datetime import datetime

class HNMSmartGateService:
    def __init__(self):
        self.device_status = {
            "face_attendance_device": "ONLINE (IP: 192.168.1.201 - Hầm B1)",
            "imou_camera_b1": "STREAMING (RTSP Active - 1080p)",
            "sync_interval_min": 15
        }

    def fetch_attendance_logs(self):
        # Giả lập đồng bộ dữ liệu quẹt mặt thực tế từ máy chấm công
        sample_logs = [
            {"emp_id": "HNM-001", "name": "Nguyễn Văn Bếp", "check_time": "2026-12-05 04:55:12", "status": "Đúng giờ (Ca sớm Ô Vàng)"},
            {"emp_id": "HNM-002", "name": "Phạm Thị Kho", "check_time": "2026-12-05 07:15:00", "status": "Trễ ca Ô Xanh (Cảnh báo mềm)"}
        ]
        return sample_logs

    def capture_imou_snapshot_event(self, event_type="IMPORT_B1"):
        snapshot_record = {
            "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "camera": "Imou B1-HanhLang",
            "event": event_type,
            "snapshot_url": "https://storage.googleapis.com/hnm-kitchenos-evidence/b1_snapshot_20261205.jpg",
            "ai_verification": "Verified match with PO #PO-2026-1205"
        }
        return snapshot_record

if __name__ == "__main__":
    service = HNMSmartGateService()
    print("Device Status:", json.dumps(service.device_status, ensure_ascii=False, indent=2))
    print("Sample Attendance:", json.dumps(service.fetch_attendance_logs(), ensure_ascii=False, indent=2))
    print("Camera Snapshot Event:", json.dumps(service.capture_imou_snapshot_event(), ensure_ascii=False, indent=2))
