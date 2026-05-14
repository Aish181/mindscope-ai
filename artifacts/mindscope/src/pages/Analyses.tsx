import { useListAnalyses } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Link } from "wouter";
import { RiskBadge } from "@/components/RiskBadge";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle2, Clock, XCircle, Loader2 } from "lucide-react";

export default function Analyses() {
  const { data: analyses, isLoading } = useListAnalyses();

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed": return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
      case "processing": return <Loader2 className="w-4 h-4 text-primary animate-spin" />;
      case "pending": return <Clock className="w-4 h-4 text-muted-foreground" />;
      case "failed": return <XCircle className="w-4 h-4 text-destructive" />;
      default: return null;
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Analysis History</h1>
          <p className="text-muted-foreground mt-1">Log of all psycho-social risk evaluations.</p>
        </div>
      </div>

      <Card className="bg-card/50 border-border backdrop-blur-sm">
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="pl-6">Profile</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Posts Scanned</TableHead>
                <TableHead>Risk Score</TableHead>
                <TableHead>Risk Level</TableHead>
                <TableHead className="text-right pr-6">Completed At</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                [1, 2, 3, 4, 5].map(i => (
                  <TableRow key={i}>
                    <TableCell className="pl-6"><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-24 rounded-full" /></TableCell>
                    <TableCell className="pr-6"><Skeleton className="h-4 w-24 ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : analyses?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                    No analyses found.
                  </TableCell>
                </TableRow>
              ) : (
                analyses?.map(analysis => (
                  <TableRow key={analysis.id} className="hover:bg-muted/50 transition-colors">
                    <TableCell className="pl-6">
                      <Link href={`/analyses/${analysis.id}`} className="font-medium hover:text-primary transition-colors">
                        {analysis.profileName}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2 capitalize text-sm">
                        {getStatusIcon(analysis.status)}
                        {analysis.status}
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {analysis.postsScanned || '-'}
                    </TableCell>
                    <TableCell>
                      <span className="font-mono">{analysis.overallRiskScore}</span>
                    </TableCell>
                    <TableCell>
                      <RiskBadge level={analysis.riskLevel} />
                    </TableCell>
                    <TableCell className="text-right text-sm text-muted-foreground pr-6">
                      {analysis.completedAt ? new Date(analysis.completedAt).toLocaleString() : '-'}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
