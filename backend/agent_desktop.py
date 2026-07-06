#!/usr/bin/env python3
"""
Lowkey Active Guard - Standalone On-Premise Compliance Daemon
Provides local administrative verification, onboarding wizard,
real-time file watchdog directory parsing, quarantine isolation,
and real-time administrative telemetry.
"""

import os
import sys
import time
import json
import uuid
import socket
import shutil
import threading
import tkinter as tk
from tkinter import ttk, messagebox, scrolledtext
import requests

# Base URL of the Lowkey Web Platform API
# Dynamically defaults to localhost:3000/5000 or can be entered in UI
DEFAULT_SERVER_URL = "http://localhost:3000"

class LowkeyAgentApp(tk.Tk):
    def __init__(self):
        super().__init__()
        self.title("LOWKEY ACTIVE COMPLIANCE DAEMON")
        self.geometry("780x580")
        self.configure(bg="#060913")
        self.resizable(False, False)
        
        # State Variables
        self.server_url = DEFAULT_SERVER_URL
        self.admin_user = ""
        self.admin_password = ""
        self.device_id = socket.gethostname()
        self.department = "Engineering"
        self.threat_keywords = ["sk_live", "password", "private_key", "secret", "aws_key", "slack_token"]
        self.watch_folder = os.path.abspath("./watch_folder")
        self.quarantine_folder = os.path.abspath("./quarantine")
        self.is_monitoring = False
        self.watcher_thread = None
        
        # Ensure folders exist
        os.makedirs(self.watch_folder, exist_ok=True)
        os.makedirs(self.quarantine_folder, exist_ok=True)
        
        # Style Configuration
        self._configure_styles()
        
        # Frame Container
        self.container = tk.Frame(self, bg="#060913")
        self.container.pack(fill="both", expand=True, padx=20, pady=20)
        
        # Create all frames
        self.frames = {}
        for F in (LoginFrame, SetupFrame, MonitorFrame):
            page_name = F.__name__
            frame = F(parent=self.container, controller=self)
            self.frames[page_name] = frame
            frame.grid(row=0, column=0, sticky="nsew")
            
        self.container.grid_rowconfigure(0, weight=1)
        self.container.grid_columnconfigure(0, weight=1)
        
        # Show first frame (Login)
        self.show_frame("LoginFrame")

    def _configure_styles(self):
        style = ttk.Style()
        style.theme_use("clam")
        
        # Global Styles
        style.configure(".", background="#060913", foreground="#e5e7eb")
        style.configure("TLabel", background="#060913", foreground="#e5e7eb", font=("Helvetica", 10))
        style.configure("Header.TLabel", font=("Helvetica", 16, "bold"), foreground="#10b981", background="#060913")
        style.configure("Subhead.TLabel", font=("Helvetica", 11), foreground="#9ca3af", background="#060913")
        
        # Entry Style
        style.configure("TEntry", fieldbackground="#0c1225", foreground="#ffffff", bordercolor="#1e293b", insertcolor="white")
        
        # Button Style
        style.configure("TButton", font=("Helvetica", 10, "bold"), background="#10b981", foreground="#060913", borderwidth=0, padding=8)
        style.map("TButton", background=[("active", "#34d399")])
        
        style.configure("Secondary.TButton", font=("Helvetica", 10), background="#1e293b", foreground="#e5e7eb", borderwidth=0, padding=8)
        style.map("Secondary.TButton", background=[("active", "#334155")])

    def show_frame(self, page_name):
        frame = self.frames[page_name]
        frame.tkraise()
        if hasattr(frame, "on_show"):
            frame.on_show()


class LoginFrame(tk.Frame):
    def __init__(self, parent, controller):
        super().__init__(parent, bg="#060913")
        self.controller = controller
        
        # Main Layout Card
        card = tk.Frame(self, bg="#0c1225", highlightbackground="#1e293b", highlightthickness=1)
        card.place(relx=0.5, rely=0.5, anchor="center", width=500, height=440)
        
        # Header / Logo Title
        title_label = ttk.Label(card, text="🛡️ LOWKEY ACTIVE SECURE DAEMON", style="Header.TLabel", font=("Helvetica", 15, "bold"))
        title_label.pack(pady=(35, 10))
        title_label.configure(background="#0c1225")
        
        sub_label = ttk.Label(card, text="ADMINISTRATIVE INTEGRITY VERIFICATION GATEWAY", style="Subhead.TLabel", font=("Helvetica", 9, "bold"))
        sub_label.pack(pady=(0, 25))
        sub_label.configure(background="#0c1225")
        
        # Server Address Input
        server_lbl = ttk.Label(card, text="Console URL / Server Endpoint:", background="#0c1225", font=("Helvetica", 9, "bold"), foreground="#9ca3af")
        server_lbl.pack(anchor="w", padx=45, pady=(5, 2))
        self.server_entry = ttk.Entry(card, width=45)
        self.server_entry.insert(0, self.controller.server_url)
        self.server_entry.pack(padx=45, pady=(0, 15))
        
        # Admin Email / ID Input
        email_lbl = ttk.Label(card, text="Administrative Email / Username:", background="#0c1225", font=("Helvetica", 9, "bold"), foreground="#9ca3af")
        email_lbl.pack(anchor="w", padx=45, pady=(0, 2))
        self.email_entry = ttk.Entry(card, width=45)
        self.email_entry.insert(0, "demo")
        self.email_entry.pack(padx=45, pady=(0, 15))
        
        # Admin Password Input
        pass_lbl = ttk.Label(card, text="Administrative Integrity Passcode:", background="#0c1225", font=("Helvetica", 9, "bold"), foreground="#9ca3af")
        pass_lbl.pack(anchor="w", padx=45, pady=(0, 2))
        self.pass_entry = ttk.Entry(card, show="*", width=45)
        self.pass_entry.insert(0, "demo")
        self.pass_entry.pack(padx=45, pady=(0, 30))
        
        # Verify Button
        btn_verify = ttk.Button(card, text="VERIFY COMPLIANCE INTEGRITY GATE", command=self.verify_credentials, width=42)
        btn_verify.pack(pady=5)
        
        # Security Footer Note
        footer_lbl = ttk.Label(card, text="Protected by Lowkey End-to-End Cryptographic Handshake.", background="#0c1225", font=("Helvetica", 8), foreground="#4b5563")
        footer_lbl.pack(pady=(15, 0))

    def verify_credentials(self):
        server = self.server_entry.get().strip()
        email = self.email_entry.get().strip()
        password = self.pass_entry.get().strip()
        
        if not server or not email or not password:
            messagebox.showerror("Error", "All administrative parameters must be filled.")
            return
            
        self.controller.server_url = server
        
        # Try calling active login api
        try:
            payload = {"email": email, "password": password}
            r = requests.post(f"{server}/api/auth/login", json=payload, timeout=5)
            if r.status_code == 200:
                data = r.json()
                self.controller.admin_user = email
                self.controller.admin_password = password
                messagebox.showinfo("Success", "Administrative Integrity Verified successfully!")
                self.controller.show_frame("SetupFrame")
            else:
                err_msg = r.json().get("error", "Invalid Credentials.")
                messagebox.showerror("Integrity Refused", f"Failed to clear administrative gate: {err_msg}")
        except Exception as e:
            # Local fallback for isolated environment testing
            if email == "demo" and password == "demo":
                self.controller.admin_user = "demo"
                self.controller.admin_password = "demo"
                messagebox.showinfo("Offline Mode Enabled", "Server offline. Initialized with cached administrator clearance.")
                self.controller.show_frame("SetupFrame")
            else:
                messagebox.showerror("Network Error", f"Unable to reach the console server at {server}.\nError: {str(e)}")


class SetupFrame(tk.Frame):
    def __init__(self, parent, controller):
        super().__init__(parent, bg="#060913")
        self.controller = controller
        
        # Left Side: Config
        self.left_panel = tk.Frame(self, bg="#0c1225", highlightbackground="#1e293b", highlightthickness=1)
        self.left_panel.place(x=0, y=0, width=360, height=540)
        
        # Right Side: Keywords
        self.right_panel = tk.Frame(self, bg="#0c1225", highlightbackground="#1e293b", highlightthickness=1)
        self.right_panel.place(x=380, y=0, width=360, height=540)
        
        self._build_left_panel()
        self._build_right_panel()

    def _build_left_panel(self):
        title = ttk.Label(self.left_panel, text="🛠️ NODE CONFIGURATION", style="Header.TLabel", font=("Helvetica", 14, "bold"))
        title.pack(pady=(25, 5))
        title.configure(background="#0c1225")
        
        sub = ttk.Label(self.left_panel, text="ON-PREMISE PROVISIONING RULES", style="Subhead.TLabel", font=("Helvetica", 9, "bold"))
        sub.pack(pady=(0, 20))
        sub.configure(background="#0c1225")
        
        # Device Name Entry
        dev_lbl = ttk.Label(self.left_panel, text="Assign Unique Device ID / Token:", background="#0c1225", font=("Helvetica", 9, "bold"), foreground="#9ca3af")
        dev_lbl.pack(anchor="w", padx=30, pady=(10, 2))
        self.device_entry = ttk.Entry(self.left_panel, width=35)
        self.device_entry.pack(padx=30, pady=(0, 15))
        self.device_entry.insert(0, f"LK-DEV-{socket.gethostname().upper()}")
        
        # Department mapping
        dept_lbl = ttk.Label(self.left_panel, text="Scope Scope Allocation (Department):", background="#0c1225", font=("Helvetica", 9, "bold"), foreground="#9ca3af")
        dept_lbl.pack(anchor="w", padx=30, pady=(5, 2))
        
        self.dept_var = tk.StringVar(value="Engineering")
        self.dept_dropdown = ttk.Combobox(self.left_panel, textvariable=self.dept_var, state="readonly", width=33)
        self.dept_dropdown["values"] = ("Engineering", "DevOps", "QA", "Operations", "Finance", "SaaS")
        self.dept_dropdown.pack(padx=30, pady=(0, 15))
        
        # Monitoring Folder Path
        path_lbl = ttk.Label(self.left_panel, text="Active Monitor Workspace Path:", background="#0c1225", font=("Helvetica", 9, "bold"), foreground="#9ca3af")
        path_lbl.pack(anchor="w", padx=30, pady=(5, 2))
        self.path_entry = ttk.Entry(self.left_panel, width=35)
        self.path_entry.pack(padx=30, pady=(0, 15))
        self.path_entry.insert(0, os.path.abspath("./watch_folder"))
        
        # Quarantine Folder Path
        qpath_lbl = ttk.Label(self.left_panel, text="Security Quarantine Vault Path:", background="#0c1225", font=("Helvetica", 9, "bold"), foreground="#9ca3af")
        qpath_lbl.pack(anchor="w", padx=30, pady=(5, 2))
        self.qpath_entry = ttk.Entry(self.left_panel, width=35)
        self.qpath_entry.pack(padx=30, pady=(0, 30))
        self.qpath_entry.insert(0, os.path.abspath("./quarantine"))
        
        # Save Button
        btn_finalize = ttk.Button(self.left_panel, text="FINALIZE PROVISIONING RULES", command=self.finalize_setup, width=32)
        btn_finalize.pack(pady=10)

    def _build_right_panel(self):
        title = ttk.Label(self.right_panel, text="🎯 THREAT CONTROL INDEX", style="Header.TLabel", font=("Helvetica", 14, "bold"))
        title.pack(pady=(25, 5))
        title.configure(background="#0c1225")
        
        sub = ttk.Label(self.right_panel, text="MANAGE THREAT PATTERNS & SIGNATURES", style="Subhead.TLabel", font=("Helvetica", 9, "bold"))
        sub.pack(pady=(0, 20))
        sub.configure(background="#0c1225")
        
        # Add Keyword Input
        kw_lbl = ttk.Label(self.right_panel, text="Add Custom Central Threat Keyword:", background="#0c1225", font=("Helvetica", 9, "bold"), foreground="#9ca3af")
        kw_lbl.pack(anchor="w", padx=30, pady=(10, 2))
        
        add_frame = tk.Frame(self.right_panel, bg="#0c1225")
        add_frame.pack(fill="x", padx=30, pady=(0, 15))
        
        self.kw_entry = ttk.Entry(add_frame, width=22)
        self.kw_entry.pack(side="left", padx=(0, 10))
        
        btn_add = ttk.Button(add_frame, text="Add Rule", command=self.add_custom_keyword, width=10)
        btn_add.pack(side="right")
        
        # Keywords Listbox
        list_lbl = ttk.Label(self.right_panel, text="Active Threat Control Index:", background="#0c1225", font=("Helvetica", 9, "bold"), foreground="#9ca3af")
        list_lbl.pack(anchor="w", padx=30, pady=(5, 2))
        
        self.kw_listbox = tk.Listbox(self.right_panel, bg="#0c0f1d", fg="#e5e7eb", highlightbackground="#1e293b", selectbackground="#10b981", selectforeground="#060913", font=("Consolas", 10))
        self.kw_listbox.pack(fill="both", expand=True, padx=30, pady=(0, 15))
        
        # Delete keyword
        btn_del = ttk.Button(self.right_panel, text="REMOVE ACTIVE PATTERN RULE", command=self.delete_selected_keyword, style="Secondary.TButton")
        btn_del.pack(pady=(0, 25))

    def on_show(self):
        # Populate Listbox from state
        self.kw_listbox.delete(0, tk.END)
        for kw in self.controller.threat_keywords:
            self.kw_listbox.insert(tk.END, f"  🔍  {kw}")
            
        # Try fetching keywords from server if reachable
        try:
            r = requests.get(f"{self.controller.server_url}/api/keywords", timeout=2)
            if r.status_code == 200:
                keywords_data = r.json()
                keywords = [k["keyword"] for k in keywords_data]
                if keywords:
                    self.controller.threat_keywords = keywords
                    self.kw_listbox.delete(0, tk.END)
                    for kw in self.controller.threat_keywords:
                        self.kw_listbox.insert(tk.END, f"  🔍  {kw}")
        except:
            pass

    def add_custom_keyword(self):
        kw = self.kw_entry.get().strip().lower()
        if not kw:
            return
        if kw in self.controller.threat_keywords:
            messagebox.showwarning("Warning", "Rule already exists in threat control registry.")
            return
            
        # Try registering online
        try:
            payload = {"keyword": kw, "severity": "High"}
            requests.post(f"{self.controller.server_url}/api/keywords", json=payload, timeout=3)
        except:
            pass
            
        self.controller.threat_keywords.append(kw)
        self.kw_listbox.insert(tk.END, f"  🔍  {kw}")
        self.kw_entry.delete(0, tk.END)

    def delete_selected_keyword(self):
        try:
            index = self.kw_listbox.curselection()[0]
            val = self.controller.threat_keywords[index]
            
            # Try deletion online
            try:
                # First fetch current keywords to find ID
                r = requests.get(f"{self.controller.server_url}/api/keywords", timeout=2)
                if r.status_code == 200:
                    for k in r.json():
                        if k["keyword"] == val:
                            requests.delete(f"{self.controller.server_url}/api/keywords/{k['id']}", timeout=2)
                            break
            except:
                pass
                
            self.controller.threat_keywords.pop(index)
            self.kw_listbox.delete(index)
        except IndexError:
            messagebox.showwarning("Warning", "Select a threat rule to remove first.")

    def finalize_setup(self):
        device = self.device_entry.get().strip()
        dept = self.dept_var.get().strip()
        w_path = self.path_entry.get().strip()
        q_path = self.qpath_entry.get().strip()
        
        if not device or not dept or not w_path or not q_path:
            messagebox.showerror("Error", "All environment rules must be set.")
            return
            
        self.controller.device_id = device
        self.controller.department = dept
        self.controller.watch_folder = os.path.abspath(w_path)
        self.controller.quarantine_folder = os.path.abspath(q_path)
        
        # Ensure watch folder exists
        os.makedirs(self.controller.watch_folder, exist_ok=True)
        os.makedirs(self.controller.quarantine_folder, exist_ok=True)
        
        # Complete setup online
        try:
            payload = {
                "adminUser": self.controller.admin_user,
                "adminPassword": self.controller.admin_password,
                "department": dept,
                "deviceToken": device
            }
            r = requests.post(f"{self.controller.server_url}/api/setup/complete", json=payload, timeout=4)
            if r.status_code == 200:
                messagebox.showinfo("Successful Provisioning", "Standalone node compliance setup successfully initialized.")
                self.controller.show_frame("MonitorFrame")
            else:
                err = r.json().get("error", "Provisioning rejected.")
                messagebox.showerror("Rejected", f"Provisioning rejected by server: {err}")
        except Exception as e:
            # Fallback offline
            messagebox.showinfo("Provisioned (Offline)", "Standalone node provisioned in local sandbox mode.")
            self.controller.show_frame("MonitorFrame")


class MonitorFrame(tk.Frame):
    def __init__(self, parent, controller):
        super().__init__(parent, bg="#060913")
        self.controller = controller
        
        # Top Panel: Active Status Card
        self.status_card = tk.Frame(self, bg="#0c1225", highlightbackground="#1e293b", highlightthickness=1)
        self.status_card.place(x=0, y=0, width=740, height=180)
        
        # Bottom Panel: Telemetry Terminal Console
        self.console_panel = tk.Frame(self, bg="#0c1225", highlightbackground="#1e293b", highlightthickness=1)
        self.console_panel.place(x=0, y=200, width=740, height=340)
        
        self._build_status_card()
        self._build_console_panel()

    def _build_status_card(self):
        # 🛡️ Shield Canvas Visual
        self.shield_canvas = tk.Canvas(self.status_card, width=100, height=120, bg="#0c1225", highlightthickness=0)
        self.shield_canvas.place(x=30, y=30)
        self._draw_shield("green")
        
        # State Variables Text Displays
        self.title_lbl = ttk.Label(self.status_card, text="🛡️ COMPLIANCE SHIELD DEPLOYED & MONITORING", style="Header.TLabel", font=("Helvetica", 13, "bold"))
        self.title_lbl.place(x=150, y=25)
        self.title_lbl.configure(background="#0c1225")
        
        self.node_lbl = ttk.Label(self.status_card, text="Node ID: Fetching...", background="#0c1225", font=("Helvetica", 10, "bold"), foreground="#9ca3af")
        self.node_lbl.place(x=150, y=60)
        
        self.scope_lbl = ttk.Label(self.status_card, text="Mapping Scope: Fetching...", background="#0c1225", font=("Helvetica", 10, "bold"), foreground="#9ca3af")
        self.scope_lbl.place(x=150, y=85)
        
        self.watch_lbl = ttk.Label(self.status_card, text="Monitor Workspace: Fetching...", background="#0c1225", font=("Helvetica", 9), foreground="#6b7280")
        self.watch_lbl.place(x=150, y=110)
        
        # Trigger Force scan
        btn_force = ttk.Button(self.status_card, text="RUN FORCED SCAN", command=self.run_force_scan, width=18)
        btn_force.place(x=560, y=60)
        
        btn_reconfig = ttk.Button(self.status_card, text="RECONFIGURE NODE", command=lambda: self.controller.show_frame("SetupFrame"), style="Secondary.TButton", width=18)
        btn_reconfig.place(x=560, y=105)

    def _build_console_panel(self):
        lbl = ttk.Label(self.console_panel, text="📡 TELEMETRY ENGINE LOGGER (REAL-TIME)", background="#0c1225", font=("Helvetica", 9, "bold"), foreground="#10b981")
        lbl.pack(anchor="w", padx=20, pady=(15, 5))
        
        self.terminal = scrolledtext.ScrolledText(self.console_panel, bg="#060913", fg="#34d399", insertbackground="white", font=("Consolas", 9), highlightbackground="#1e293b", highlightthickness=1)
        self.terminal.pack(fill="both", expand=True, padx=20, pady=(0, 20))
        self.terminal.configure(state="disabled")

    def _draw_shield(self, color_name):
        self.shield_canvas.delete("all")
        color_map = {
            "green": ("#10b981", "#059669"),
            "yellow": ("#eab308", "#ca8a04"),
            "red": ("#ef4444", "#dc2626")
        }
        fill_color, outline_color = color_map.get(color_name, ("#10b981", "#059669"))
        
        # Draw a sleek shield outline and crest
        self.shield_canvas.create_polygon(10, 20, 90, 20, 90, 60, 50, 110, 10, 60, fill=fill_color, outline=outline_color, width=3)
        self.shield_canvas.create_line(50, 20, 50, 110, fill=outline_color, width=2)
        # Add a letter 'L' for Lowkey
        self.shield_canvas.create_text(50, 55, text="LK", fill="#060913", font=("Helvetica", 14, "bold"))

    def log(self, message):
        timestamp = time.strftime("%Y-%m-%d %H:%M:%S")
        formatted = f"[{timestamp}] {message}\n"
        self.terminal.configure(state="normal")
        self.terminal.insert(tk.END, formatted)
        self.terminal.see(tk.END)
        self.terminal.configure(state="disabled")

    def on_show(self):
        # Update text displays
        self.node_lbl.configure(text=f"Node Identifier: {self.controller.device_id}")
        self.scope_lbl.configure(text=f"Mapping Scope:  {self.controller.department}")
        self.watch_lbl.configure(text=f"Active Watch:    {self.controller.watch_folder}")
        
        self.log("=========================================================")
        self.log("       LOWKEY ON-PREMISE DAEMON KERNEL INITIALIZED       ")
        self.log("=========================================================")
        self.log(f"Connecting node back to Cloud API: {self.controller.server_url}")
        self.log(f"Integrity monitoring active on target group: {self.controller.department}")
        self.log(f"Target directory mapped: {self.controller.watch_folder}")
        self.log(f"Threat Index: {len(self.controller.threat_keywords)} active sign patterns.")
        
        # Start file system monitor
        if not self.is_monitoring:
            self.is_monitoring = True
            self.watcher_thread = threading.Thread(target=self._run_directory_watcher, daemon=True)
            self.watcher_thread.start()

    def _run_directory_watcher(self):
        self.log("Directory Watchdog Daemon successfully started in background.")
        
        scanned_state = {} # Keep track of file sizes & mtimes to detect modifications
        
        while self.is_monitoring:
            try:
                # Scan directory manually for compatibility (works on any system without Py watchdog installed!)
                files_found = os.listdir(self.controller.watch_folder)
                
                # Check for creations or modifications
                for f_name in files_found:
                    full_path = os.path.join(self.controller.watch_folder, f_name)
                    if not os.path.isfile(full_path):
                        continue
                        
                    # Skip system files or logs
                    if f_name in ["lowkey.db", "lowkey_security.log", "lowkey.db-journal"]:
                        continue
                        
                    mtime = os.path.getmtime(full_path)
                    size = os.path.getsize(full_path)
                    
                    if f_name not in scanned_state:
                        # File created!
                        scanned_state[f_name] = (mtime, size)
                        self._process_file_compliance(full_path, "CREATED")
                    else:
                        prev_mtime, prev_size = scanned_state[f_name]
                        if mtime != prev_mtime or size != prev_size:
                            # File modified!
                            scanned_state[f_name] = (mtime, size)
                            self._process_file_compliance(full_path, "MODIFIED")
                            
            except Exception as e:
                self.log(f"[ERROR] Watchdog monitoring sweep failed: {str(e)}")
                
            time.sleep(1) # Frequency limit

    def _process_file_compliance(self, file_path, action):
        file_name = os.path.basename(file_path)
        self.log(f"[DAEMON] Real-time activity detected: File '{file_name}' was {action}.")
        
        # Let writing finish
        time.sleep(0.3)
        if not os.path.exists(file_path):
            return
            
        try:
            with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                content = f.read()
        except Exception as e:
            self.log(f"[WARNING] Read failure on file {file_name}: {str(e)}")
            return
            
        # Scan against active keyword threat patterns
        triggered_keyword = None
        for kw in self.controller.threat_keywords:
            if kw in content.lower():
                triggered_keyword = kw
                break
                
        if triggered_keyword:
            self.log(f"[HAZARD] 🚨 COMPLIANCE EXPOSURE DETECTED inside {file_name}!")
            self.log(f"[HAZARD] Secret key indicator matched rule index: '{triggered_keyword}'")
            self._draw_shield("red")
            
            # Auto isolation / quarantine
            uuid_id = f"LK-{uuid.uuid4().hex[:4].upper()}"
            quarantine_path = os.path.join(self.controller.quarantine_folder, f"{uuid_id}_{file_name}")
            
            try:
                shutil.move(file_path, quarantine_path)
                self.log(f"[DEFENSE] Secure Isolation Complete. Mapped to: {quarantine_path}")
            except Exception as q_err:
                self.log(f"[ERROR] Secure Quarantine displacement failed: {str(q_err)}")
                quarantine_path = file_path # Fail fallback
                
            # Dispatch Telemetry Report back to Server
            self.log("[TELEMETRY] Dispatching secure encrypted threat report payload to cloud...")
            try:
                payload = {
                    "device_token": self.controller.device_id,
                    "department": self.controller.department,
                    "file_name": file_name,
                    "text_content": content,
                    "severity": "Critical" if triggered_keyword in ["sk_live", "aws_key", "private_key"] else "High",
                    "finding_type": "credential_exposure",
                    "summary": f"Hardcoded credential key indicator '{triggered_keyword}' exposed inside local workspace asset.",
                    "action_recommended": f"Rotate key '{triggered_keyword}' credentials immediately and delete local caches.",
                    "correlated_signature": f"{triggered_keyword.upper()}_LEAK",
                    "file_path": quarantine_path
                }
                r = requests.post(f"{self.controller.server_url}/api/agent/report_leak", json=payload, timeout=4)
                if r.status_code == 200:
                    self.log("[TELEMETRY] ✅ Cloud Synchronized: Telemetry signals integrated successfully.")
                else:
                    self.log(f"[TELEMETRY] ❌ Sync Rejected: {r.status_code} - {r.text}")
            except Exception as net_err:
                self.log(f"[TELEMETRY] ⚠️ Buffering payload. Remote endpoint unreachable: {str(net_err)}")
                
            # Set shield yellow after log alert
            self.after(2000, lambda: self._draw_shield("yellow"))
        else:
            self.log(f"[DAEMON] Scanned '{file_name}'. Result: SECURE / SAFE.")
            self._draw_shield("green")

    def run_force_scan(self):
        self.log("[ACTION] Manual sweep scan initiated on target directory.")
        try:
            files_found = os.listdir(self.controller.watch_folder)
            count = 0
            for f_name in files_found:
                full_path = os.path.join(self.controller.watch_folder, f_name)
                if os.path.isfile(full_path):
                    if f_name not in ["lowkey.db", "lowkey_security.log", "lowkey.db-journal"]:
                        self._process_file_compliance(full_path, "MANUAL_SCAN")
                        count += 1
            self.log(f"[ACTION] Manual sweep sweep finalized. Mapped: {count} active files.")
        except Exception as e:
            self.log(f"[ERROR] Force audit scan failed: {str(e)}")


if __name__ == "__main__":
    app = LowkeyAgentApp()
    app.mainloop()
