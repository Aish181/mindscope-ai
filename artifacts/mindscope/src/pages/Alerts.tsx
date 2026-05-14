import { useListAlerts, useMarkAlertRead, getListAlertsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Bell, Check, AlertTriangle, AlertCircle, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";

export default function Alerts() {
  const { data: alerts, isLoading } = useListAlerts();
  const markRead = useMarkAlertRead();
  const queryClient = useQueryClient();

  const getSeverityStyles = (severity: string) => {
    switch (severity) {
      case "critical": return "border-rose-500/50 bg-rose-500/5 text-rose-400";
      case "high": return "border-red-500/50 bg-red-500/5 text-red-400";
      case "warning": return "border-yellow-500/50 bg-yellow-500/5 text-yellow-400";
      case "info": return "border-blue-500/50 bg-blue-500/5 text-blue-400";
      default: return "border-border bg-card text-foreground";
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case "critical": return <AlertTriangle className="w-5 h-5 text-rose-400" />;
      case "high": return <AlertCircle className="w-5 h-5 text-red-400" />;
      case "warning": return <AlertTriangle className="w-5 h-5 text-yellow-400" />;
      case "info": return <Info className="w-5 h-5 text-blue-400" />;
      default: return <Bell className="w-5 h-5 text-muted-foreground" />;
    }
  };

  const handleMarkRead = (id: number) => {
    markRead.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAlertsQueryKey() });
      }
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-4xl mx-auto">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">System Alerts</h1>
          <p className="text-muted-foreground mt-1">Real-time notifications for critical threshold breaches.</p>
        </div>
      </div>

      <div className="space-y-4">
        {isLoading ? (
          [1, 2, 3].map(i => (
            <Card key={i} className="bg-card/50 border-border backdrop-blur-sm">
              <CardContent className="p-6 flex items-start gap-4">
                <Skeleton className="w-10 h-10 rounded-full" />
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-5 w-1/3" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </CardContent>
            </Card>
          ))
        ) : alerts?.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-border rounded-xl">
            <Bell className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-foreground">No active alerts</h3>
            <p className="text-muted-foreground">All systems normal. No critical thresholds breached.</p>
          </div>
        ) : (
          alerts?.map(alert => (
            <Card 
              key={alert.id} 
              className={cn(
                "backdrop-blur-sm transition-all duration-300", 
                getSeverityStyles(alert.severity),
                alert.isRead && "opacity-60 saturate-50"
              )}
            >
              <CardContent className="p-6 flex items-start gap-4">
                <div className="mt-1 bg-background/50 p-2 rounded-full border border-current/20">
                  {getSeverityIcon(alert.severity)}
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-foreground flex items-center gap-2">
                      {alert.title}
                      {!alert.isRead && <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />}
                    </h3>
                    <span className="text-xs text-muted-foreground">
                      {new Date(alert.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-sm opacity-90">{alert.message}</p>
                  <p className="text-xs font-mono mt-2 opacity-70">
                    Target Profile: {alert.profileName}
                  </p>
                </div>
                {!alert.isRead && (
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => handleMarkRead(alert.id)}
                    className="shrink-0 hover:bg-background/50"
                    disabled={markRead.isPending}
                  >
                    <Check className="w-4 h-4 mr-2" />
                    Mark Read
                  </Button>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
