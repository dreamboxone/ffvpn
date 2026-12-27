package service

import (
	"context"
	"net/http"
	"sync"
	"time"

	"github.com/armanlife/firefox-vpn-client/core/internal/warp"
)

// LuCI polls diagnostics because a full WAN test can outlive an ubus request.
type luciDiagnostic struct {
	mu   sync.Mutex
	view luciDiagnosticStatus
}

type luciDiagnosticStatus struct {
	State  string `json:"state"`
	Result any    `json:"result,omitempty"`
	Error  string `json:"error,omitempty"`
}

func (job *luciDiagnostic) respond(w http.ResponseWriter, r *http.Request, run func(context.Context) (any, error)) {
	job.mu.Lock()
	if r.Method == http.MethodPost && job.view.State != "running" {
		job.view = luciDiagnosticStatus{State: "running"}
		go func() {
			ctx, cancel := context.WithTimeout(context.Background(), 4*time.Minute)
			defer cancel()
			result, err := run(ctx)
			job.mu.Lock()
			defer job.mu.Unlock()
			job.view = luciDiagnosticStatus{State: "done", Result: result}
			if err != nil {
				job.view.Error = err.Error()
			}
		}()
	}
	view := job.view
	job.mu.Unlock()
	if view.State == "" {
		view.State = "idle"
	}
	writeJSON(w, http.StatusOK, view)
}

func (s *dashboardServer) handleLuCIWarp(w http.ResponseWriter, r *http.Request) {
	if r.Method == http.MethodPost && !warp.Available() {
		writeError(w, http.StatusConflict, "the WARP engine is not available")
		return
	}
	s.luciWarp.respond(w, r, func(ctx context.Context) (any, error) {
		return s.d.runWarpTest(ctx), nil
	})
}

func (s *dashboardServer) handleLuCIPing(w http.ResponseWriter, r *http.Request) {
	s.luciPing.respond(w, r, func(ctx context.Context) (any, error) {
		_, _, err := s.d.PingAll(ctx, nil, true, PingProgress{})
		if err == nil {
			err = ctx.Err()
		}
		return nil, err
	})
}
