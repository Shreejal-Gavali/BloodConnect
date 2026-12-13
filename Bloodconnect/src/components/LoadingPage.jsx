import React from "react";

export default function LoadingPage() {
  return (
    <div className="loading-screen">
      <svg className="blood-drop" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
          d="M32 6C32 6 12 28.5 12 42C12 53.0457 20.9543 60 32 60C43.0457 60 52 53.0457 52 42C52 28.5 32 6 32 6Z"
          fill="#E53935"
          stroke="#FF8A80"
          strokeWidth="2.5"
        />
        <path d="M25 38H39M32 31V45" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
      <h1 className="loading-title">
        Blood<span>Connect</span>
      </h1>
      <p className="loading-sub">Connecting Voluntary Blood Donors & Emergency Requests</p>
      <div className="loading-bar">
        <div className="loading-bar-fill" />
      </div>
    </div>
  );
}
