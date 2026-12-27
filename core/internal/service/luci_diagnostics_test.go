package service

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"testing/synctest"
)

func TestLuCIDiagnosticPollsOneRunningJob(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		var job luciDiagnostic
		unblock := make(chan struct{})
		starts := 0
		run := func(context.Context) (any, error) {
			starts++
			<-unblock
			return "test result", nil
		}
		request := func(method string) luciDiagnosticStatus {
			w := httptest.NewRecorder()
			job.respond(w, httptest.NewRequest(method, "/api/diagnostics/ping", nil), run)
			var status luciDiagnosticStatus
			if err := json.Unmarshal(w.Body.Bytes(), &status); err != nil {
				t.Fatal(err)
			}
			return status
		}
		if got := request(http.MethodGet); got.State != "idle" {
			t.Fatalf("initial status: %+v", got)
		}
		for _, method := range []string{http.MethodPost, http.MethodGet, http.MethodPost} {
			if got := request(method); got.State != "running" {
				t.Fatalf("%s during the test: %+v", method, got)
			}
		}
		close(unblock)
		synctest.Wait()
		if got := request(http.MethodGet); got.State != "done" || got.Result != "test result" || starts != 1 {
			t.Fatalf("finished status: %+v, started %d times", got, starts)
		}
	})
}
