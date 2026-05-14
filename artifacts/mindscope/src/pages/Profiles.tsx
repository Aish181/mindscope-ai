import { useListProfiles } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useState } from "react";
import { Link } from "wouter";
import { Search, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RiskBadge } from "@/components/RiskBadge";
import { PlatformIcon } from "@/components/PlatformIcon";
import { Skeleton } from "@/components/ui/skeleton";

export default function Profiles() {
  const { data: profiles, isLoading } = useListProfiles();
  const [search, setSearch] = useState("");

  const filtered = profiles?.filter(p => 
    p.name.toLowerCase().includes(search.toLowerCase()) || 
    p.handle.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Monitored Profiles</h1>
          <p className="text-muted-foreground mt-1">Manage and track psychological risk across social media platforms.</p>
        </div>
        <Button>
          <Plus className="w-4 h-4 mr-2" />
          Add Profile
        </Button>
      </div>

      <Card className="bg-card/50 border-border backdrop-blur-sm">
        <CardHeader className="py-4">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search profiles by name or handle..." 
              className="pl-9 bg-background/50 border-border"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-border">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead>Profile</TableHead>
                  <TableHead>Platform</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Risk Score</TableHead>
                  <TableHead>Risk Level</TableHead>
                  <TableHead className="text-right">Last Analysed</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  [1, 2, 3, 4, 5].map(i => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-24 rounded-full" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-24 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : filtered?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                      No profiles found.
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered?.map(profile => (
                    <TableRow key={profile.id} className="hover:bg-muted/50 cursor-pointer transition-colors">
                      <TableCell>
                        <Link href={`/profiles/${profile.id}`} className="flex items-center gap-3">
                          <div className="font-medium">{profile.name}</div>
                          <div className="text-xs text-muted-foreground">@{profile.handle}</div>
                        </Link>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 text-muted-foreground capitalize text-sm">
                          <PlatformIcon platform={profile.platform} className="w-4 h-4" />
                          {profile.platform}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${profile.status === 'active' ? 'bg-emerald-500' : profile.status === 'flagged' ? 'bg-red-500' : 'bg-gray-500'}`} />
                          <span className="text-sm capitalize">{profile.status}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm">{profile.riskScore}</span>
                          <div className="w-16 h-1.5 bg-muted rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-primary" 
                              style={{ width: `${profile.riskScore}%` }}
                            />
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <RiskBadge level={profile.riskLevel} />
                      </TableCell>
                      <TableCell className="text-right text-sm text-muted-foreground">
                        {new Date(profile.lastAnalysedAt).toLocaleDateString()}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
