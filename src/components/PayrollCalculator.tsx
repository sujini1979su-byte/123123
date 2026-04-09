import React, { useState, useCallback } from 'react';
import * as XLSX from 'xlsx';
import { Upload, Download, Settings, Users, Calculator, Plus, Trash2, FileSpreadsheet } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Eye } from 'lucide-react';
import { Employee, CalculationResult, PayrollSettings } from '../types';
import { calculatePayroll, DEFAULT_SETTINGS } from '../lib/payroll';
import { cn } from '@/lib/utils';

export default function PayrollCalculator() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [settings, setSettings] = useState<PayrollSettings>(DEFAULT_SETTINGS);
  const [results, setResults] = useState<CalculationResult[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  const processEmployees = useCallback((data: Employee[]) => {
    setEmployees(data);
    const calculated = data.map(emp => calculatePayroll(emp, settings));
    setResults(calculated);
  }, [settings]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const bstr = evt.target?.result;
      const wb = XLSX.read(bstr, { type: 'binary' });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data = XLSX.utils.sheet_to_json(ws) as any[];

      const parsedEmployees: Employee[] = data.map((row, index) => ({
        id: Math.random().toString(36).substr(2, 9),
        name: row['성명'] || row['이름'] || row['Name'] || `직원 ${index + 1}`,
        baseSalary: Number(row['기본급'] || row['Base Salary'] || 0),
        overtimeHours: Number(row['연장근로시간'] || row['Overtime Hours'] || 0),
        mealAllowance: Number(row['식대'] || row['Meal Allowance'] || 0),
        otherAllowances: Number(row['기타수당'] || row['Other Allowances'] || 0),
      }));

      processEmployees(parsedEmployees);
    };
    reader.readAsBinaryString(file);
  };

  const handleExport = () => {
    const exportData = results.map(r => ({
      '성명': r.employee.name,
      '기본급': r.employee.baseSalary,
      '연장수당': r.overtimePay,
      '식대': r.employee.mealAllowance,
      '기타수당': r.employee.otherAllowances,
      '총지급액': r.totalGross,
      '국민연금': r.nationalPension,
      '건강보험': r.healthInsurance,
      '장기요양': r.longTermCare,
      '고용보험': r.employmentInsurance,
      '소득세': r.incomeTax,
      '지방소득세': r.localIncomeTax,
      '공제합계': r.totalDeductions,
      '실수령액': r.netPay,
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "급여계산결과");
    XLSX.writeFile(wb, `급여계산_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const formatKRW = (value: number) => {
    return new Intl.NumberFormat('ko-KR', { style: 'currency', currency: 'KRW' }).format(value);
  };

  return (
    <div className="container mx-auto py-8 px-4 max-w-7xl space-y-8">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <Calculator className="h-8 w-8 text-blue-600" />
            Payroll Master
          </h1>
          <p className="text-slate-500 mt-1">사내 급여 자동 계산 및 관리 시스템</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={() => setEmployees([])} disabled={employees.length === 0}>
            <Trash2 className="h-4 w-4 mr-2" />
            초기화
          </Button>
          <Button onClick={handleExport} disabled={results.length === 0} className="bg-blue-600 hover:bg-blue-700">
            <Download className="h-4 w-4 mr-2" />
            엑셀 다운로드
          </Button>
        </div>
      </header>

      <Tabs defaultValue="calculator" className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-2 mb-8">
          <TabsTrigger value="calculator" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            급여 계산기
          </TabsTrigger>
          <TabsTrigger value="settings" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            요율 설정
          </TabsTrigger>
        </TabsList>

        <TabsContent value="calculator" className="space-y-6">
          {employees.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                "border-2 border-dashed rounded-xl p-12 flex flex-col items-center justify-center transition-colors",
                isDragging ? "border-blue-500 bg-blue-50" : "border-slate-200 bg-slate-50"
              )}
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const file = e.dataTransfer.files[0];
                if (file) {
                  const input = document.createElement('input');
                  input.type = 'file';
                  const dataTransfer = new DataTransfer();
                  dataTransfer.items.add(file);
                  input.files = dataTransfer.files;
                  handleFileUpload({ target: input } as any);
                }
              }}
            >
              <div className="bg-white p-4 rounded-full shadow-sm mb-4">
                <Upload className="h-10 w-10 text-blue-500" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900">직원 목록 엑셀 파일을 업로드하세요</h3>
              <p className="text-slate-500 text-center max-w-sm mt-2">
                성명, 기본급, 연장근로시간, 식대 컬럼이 포함된 .xlsx 파일을 드래그하거나 클릭하여 선택하세요.
              </p>
              <div className="mt-6 flex gap-3">
                <Label htmlFor="file-upload" className="cursor-pointer">
                  <div className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors font-medium">
                    파일 선택하기
                  </div>
                  <Input id="file-upload" type="file" className="hidden" accept=".xlsx, .xls" onChange={handleFileUpload} />
                </Label>
                <Button variant="outline" onClick={() => {
                  const sampleEmployees: Employee[] = [
                    { id: '1', name: '김철수', baseSalary: 3500000, overtimeHours: 10, mealAllowance: 200000, otherAllowances: 0 },
                    { id: '2', name: '이영희', baseSalary: 4200000, overtimeHours: 5, mealAllowance: 200000, otherAllowances: 100000 },
                    { id: '3', name: '박민수', baseSalary: 2800000, overtimeHours: 20, mealAllowance: 200000, otherAllowances: 0 },
                  ];
                  processEmployees(sampleEmployees);
                }}>
                  샘플 데이터로 시작
                </Button>
              </div>
            </motion.div>
          ) : (
            <div className="grid gap-6">
              <Card className="border-none shadow-md overflow-hidden">
                <CardHeader className="bg-slate-50 border-b">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>급여 계산 내역</CardTitle>
                      <CardDescription>총 {employees.length}명의 직원이 등록되었습니다.</CardDescription>
                    </div>
                    <Badge variant="secondary" className="px-3 py-1 text-sm font-medium">
                      2024년 기준 요율 적용됨
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-slate-50/50">
                          <TableHead className="w-[120px]">성명</TableHead>
                          <TableHead>기본급</TableHead>
                          <TableHead>연장수당</TableHead>
                          <TableHead>총 지급액</TableHead>
                          <TableHead className="text-red-600">공제 합계</TableHead>
                          <TableHead className="font-bold text-blue-600">실수령액</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        <AnimatePresence>
                          {results.map((result, idx) => (
                            <motion.tr
                              key={result.employee.id}
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              transition={{ delay: idx * 0.05 }}
                              className="hover:bg-slate-50 transition-colors"
                            >
                              <TableCell className="font-medium">{result.employee.name}</TableCell>
                              <TableCell>{formatKRW(result.employee.baseSalary)}</TableCell>
                              <TableCell>{formatKRW(result.overtimePay)}</TableCell>
                              <TableCell className="font-semibold">{formatKRW(result.totalGross)}</TableCell>
                              <TableCell className="text-red-500">{formatKRW(result.totalDeductions)}</TableCell>
                              <TableCell className="font-bold text-blue-700">
                                <div className="flex items-center justify-between">
                                  {formatKRW(result.netPay)}
                                  <Dialog>
                                    <DialogTrigger asChild>
                                      <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-blue-600">
                                        <Eye className="h-4 w-4" />
                                      </Button>
                                    </DialogTrigger>
                                    <DialogContent className="max-w-md">
                                      <DialogHeader>
                                        <DialogTitle>{result.employee.name}님의 급여 상세</DialogTitle>
                                        <DialogDescription>세부 지급 및 공제 내역입니다.</DialogDescription>
                                      </DialogHeader>
                                      <div className="space-y-4 py-4">
                                        <div className="space-y-2">
                                          <h4 className="text-sm font-semibold text-slate-900 border-b pb-1">지급 내역</h4>
                                          <div className="flex justify-between text-sm">
                                            <span className="text-slate-500">기본급</span>
                                            <span>{formatKRW(result.employee.baseSalary)}</span>
                                          </div>
                                          <div className="flex justify-between text-sm">
                                            <span className="text-slate-500">연장근로수당</span>
                                            <span>{formatKRW(result.overtimePay)}</span>
                                          </div>
                                          <div className="flex justify-between text-sm">
                                            <span className="text-slate-500">식대 (비과세)</span>
                                            <span>{formatKRW(result.employee.mealAllowance)}</span>
                                          </div>
                                          <div className="flex justify-between text-sm font-medium pt-1 border-t">
                                            <span>총 지급액</span>
                                            <span className="text-blue-600">{formatKRW(result.totalGross)}</span>
                                          </div>
                                        </div>
                                        <div className="space-y-2">
                                          <h4 className="text-sm font-semibold text-slate-900 border-b pb-1">공제 내역</h4>
                                          <div className="flex justify-between text-sm">
                                            <span className="text-slate-500">국민연금</span>
                                            <span>{formatKRW(result.nationalPension)}</span>
                                          </div>
                                          <div className="flex justify-between text-sm">
                                            <span className="text-slate-500">건강보험</span>
                                            <span>{formatKRW(result.healthInsurance)}</span>
                                          </div>
                                          <div className="flex justify-between text-sm">
                                            <span className="text-slate-500">장기요양보험</span>
                                            <span>{formatKRW(result.longTermCare)}</span>
                                          </div>
                                          <div className="flex justify-between text-sm">
                                            <span className="text-slate-500">고용보험</span>
                                            <span>{formatKRW(result.employmentInsurance)}</span>
                                          </div>
                                          <div className="flex justify-between text-sm">
                                            <span className="text-slate-500">소득세</span>
                                            <span>{formatKRW(result.incomeTax)}</span>
                                          </div>
                                          <div className="flex justify-between text-sm">
                                            <span className="text-slate-500">지방소득세</span>
                                            <span>{formatKRW(result.localIncomeTax)}</span>
                                          </div>
                                          <div className="flex justify-between text-sm font-medium pt-1 border-t text-red-600">
                                            <span>총 공제액</span>
                                            <span>{formatKRW(result.totalDeductions)}</span>
                                          </div>
                                        </div>
                                        <div className="pt-4 border-t-2 border-slate-100 flex justify-between items-center">
                                          <span className="text-lg font-bold">실수령액</span>
                                          <span className="text-2xl font-bold text-blue-700">{formatKRW(result.netPay)}</span>
                                        </div>
                                      </div>
                                    </DialogContent>
                                  </Dialog>
                                </div>
                              </TableCell>
                            </motion.tr>
                          ))}
                        </AnimatePresence>
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>

              <div className="grid md:grid-cols-3 gap-6">
                <Card className="bg-blue-50 border-blue-100">
                  <CardHeader className="pb-2">
                    <CardDescription className="text-blue-600 font-medium">총 지급 합계</CardDescription>
                    <CardTitle className="text-2xl text-blue-900">
                      {formatKRW(results.reduce((acc, curr) => acc + curr.totalGross, 0))}
                    </CardTitle>
                  </CardHeader>
                </Card>
                <Card className="bg-red-50 border-red-100">
                  <CardHeader className="pb-2">
                    <CardDescription className="text-red-600 font-medium">총 공제 합계</CardDescription>
                    <CardTitle className="text-2xl text-red-900">
                      {formatKRW(results.reduce((acc, curr) => acc + curr.totalDeductions, 0))}
                    </CardTitle>
                  </CardHeader>
                </Card>
                <Card className="bg-emerald-50 border-emerald-100">
                  <CardHeader className="pb-2">
                    <CardDescription className="text-emerald-600 font-medium">총 실지급액</CardDescription>
                    <CardTitle className="text-2xl text-emerald-900">
                      {formatKRW(results.reduce((acc, curr) => acc + curr.netPay, 0))}
                    </CardTitle>
                  </CardHeader>
                </Card>
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="settings">
          <Card>
            <CardHeader>
              <CardTitle>급여 계산 설정</CardTitle>
              <CardDescription>보험 요율 및 근로 기준을 설정합니다. (단위: % 또는 시간)</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="pension">국민연금 요율 (%)</Label>
                  <Input 
                    id="pension" 
                    type="number" 
                    step="0.01" 
                    value={settings.nationalPensionRate * 100} 
                    onChange={(e) => setSettings({...settings, nationalPensionRate: Number(e.target.value) / 100})}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="health">건강보험 요율 (%)</Label>
                  <Input 
                    id="health" 
                    type="number" 
                    step="0.01" 
                    value={settings.healthInsuranceRate * 100} 
                    onChange={(e) => setSettings({...settings, healthInsuranceRate: Number(e.target.value) / 100})}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="longterm">장기요양보험 요율 (건강보험의 %)</Label>
                  <Input 
                    id="longterm" 
                    type="number" 
                    step="0.01" 
                    value={settings.longTermCareRate * 100} 
                    onChange={(e) => setSettings({...settings, longTermCareRate: Number(e.target.value) / 100})}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="employment">고용보험 요율 (%)</Label>
                  <Input 
                    id="employment" 
                    type="number" 
                    step="0.01" 
                    value={settings.employmentInsuranceRate * 100} 
                    onChange={(e) => setSettings({...settings, employmentInsuranceRate: Number(e.target.value) / 100})}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="workingHours">월 소정 근로시간 (시간)</Label>
                  <Input 
                    id="workingHours" 
                    type="number" 
                    value={settings.workingHoursPerMonth} 
                    onChange={(e) => setSettings({...settings, workingHoursPerMonth: Number(e.target.value)})}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="overtime">연장근로 가산율 (배수)</Label>
                  <Input 
                    id="overtime" 
                    type="number" 
                    step="0.1" 
                    value={settings.overtimeMultiplier} 
                    onChange={(e) => setSettings({...settings, overtimeMultiplier: Number(e.target.value)})}
                  />
                </div>
              </div>
              <div className="pt-4 border-t flex justify-end">
                <Button onClick={() => processEmployees(employees)} className="bg-slate-900">
                  설정 적용 및 재계산
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <footer className="text-center text-slate-400 text-sm pb-8">
        <p>© 2024 Payroll Master. 모든 계산 결과는 참고용이며 실제 법적 효력은 없습니다.</p>
      </footer>
    </div>
  );
}
