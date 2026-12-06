import React, { useState } from 'react';
import { Lock, Minus, Plus, ShieldCheck, UserPlus } from 'lucide-react';
import { CrmStore } from '../store/useCrmStore';
import { FuelType, ShowroomUser, UserRole, Vehicle } from '../types/crm';
import { formatINR } from '../utils/formatters';
import { Modal, StatusBadge, VehicleImage } from './CommonUI';

export function VehiclesModule({
  store,
  role,
}: {
  store: CrmStore;
  role: UserRole;
}) {
  const { data } = store;
  const isAdmin = role === 'Admin';

  const [addVehicleOpen, setAddVehicleOpen] = useState(false);
  const [editVehicle, setEditVehicle] = useState<Vehicle | null>(null);
  const [addUserOpen, setAddUserOpen] = useState(false);

  // Vehicle form
  const [vName, setVName] = useState('');
  const [vBody, setVBody] = useState<Vehicle['bodyType']>('SUV');
  const [vFuel, setVFuel] = useState<FuelType>('Petrol');
  const [vPrice, setVPrice] = useState(1150000);
  const [vStock, setVStock] = useState(4);
  const [vTrans, setVTrans] = useState('6-Speed Automatic');
  const [vRange, setVRange] = useState('17.5 km/l');

  // User form
  const [uName, setUName] = useState('');
  const [uRole, setURole] = useState<UserRole>('Sales Executive');
  const [uEmail, setUEmail] = useState('');
  const [uPhone, setUPhone] = useState('');
  const [uTarget, setUTarget] = useState(4000000);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0A2540]">
            Vehicles & Showroom Inventory ({data.vehicles.length})
          </h1>
          <p className="text-xs text-slate-500">
            Ex-showroom pricing and live stock availability.
            {!isAdmin && ' Switch to Admin role to adjust stock, pricing, or team roster.'}
          </p>
        </div>

        {isAdmin ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setEditVehicle(null);
                setVName('');
                setVPrice(1150000);
                setVStock(4);
                setAddVehicleOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ED0] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Vehicle Model
            </button>
          </div>
        ) : (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-blue-100 text-xs text-slate-600">
            <Lock className="w-3.5 h-3.5 text-[#0B5FFF]" />
            Stock edits locked to Admin role
          </div>
        )}
      </div>

      {/* Vehicle Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {data.vehicles.map((v) => {
          const activeDeals = data.deals.filter(
            (d) => d.vehicleId === v.id && (d.stage === 'Quotation' || d.stage === 'Booking')
          ).length;

          return (
            <div
              key={v.id}
              className="bg-white rounded-xl border border-blue-100 shadow-xs overflow-hidden flex flex-col"
            >
              <div className="p-3 pb-0">
                <VehicleImage vehicle={v} className="w-full h-44" />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#0A2540]">{v.name}</h3>
                    <StatusBadge
                      label={`${v.stock} in stock`}
                      tone={v.stock <= 2 ? 'amber' : 'green'}
                    />
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {v.bodyType} · {v.fuel} · {v.transmission}
                  </div>
                </div>

                <div className="pt-2 border-t border-blue-50 flex items-center justify-between text-xs">
                  <div>
                    <div className="text-[11px] text-slate-400">Ex-Showroom</div>
                    <div className="text-sm font-bold text-[#0B5FFF] font-mono-num">
                      {formatINR(v.exShowroomPrice)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-slate-400">Efficiency / Range</div>
                    <div className="font-semibold text-[#0A2540]">{v.mileageOrRange}</div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-blue-50 text-xs">
                  <span className="text-slate-500 font-mono-num">
                    {activeDeals} open deal(s)
                  </span>

                  {isAdmin && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          store.updateVehicle(v.id, { stock: Math.max(0, v.stock - 1) })
                        }
                        className="p-1.5 rounded-lg border border-blue-100 hover:bg-[#F4F8FF] cursor-pointer"
                        title="Decrease stock"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => store.updateVehicle(v.id, { stock: v.stock + 1 })}
                        className="p-1.5 rounded-lg border border-blue-100 hover:bg-[#F4F8FF] cursor-pointer"
                        title="Increase stock"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditVehicle(v);
                          setVName(v.name);
                          setVBody(v.bodyType);
                          setVFuel(v.fuel);
                          setVPrice(v.exShowroomPrice);
                          setVStock(v.stock);
                          setVTrans(v.transmission);
                          setVRange(v.mileageOrRange);
                          setAddVehicleOpen(true);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#E8F1FF] text-[#0B5FFF] font-semibold hover:bg-blue-100 cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Admin User Management Section */}
      {isAdmin && (
        <div className="bg-white rounded-xl border border-blue-100 p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#0B5FFF]" />
              <div>
                <h2 className="text-sm font-bold text-[#0A2540]">
                  Showroom Users & Sales Targets (Admin Only)
                </h2>
                <p className="text-xs text-slate-500">
                  Manage sales executives, showroom managers, and active roster status.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setUName('');
                setUEmail('');
                setUPhone('');
                setAddUserOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ED0] cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" /> Add Team Member
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs min-w-[680px]">
              <thead>
                <tr className="border-b border-blue-100 bg-[#F4F8FF]/70 text-[11px] font-semibold text-slate-500">
                  <th className="py-2.5 px-3">Name</th>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3">Email</th>
                  <th className="py-2.5 px-3">Monthly Target</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Toggle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-50">
                {data.users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5 px-3 font-semibold text-[#0A2540]">{u.name}</td>
                    <td className="py-2.5 px-3">
                      <StatusBadge label={u.role} tone="blue" />
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{u.email}</td>
                    <td className="py-2.5 px-3 font-mono-num">
                      {u.monthlyTarget > 0 ? formatINR(u.monthlyTarget) : '—'}
                    </td>
                    <td className="py-2.5 px-3">
                      <StatusBadge
                        label={u.active ? 'Active' : 'Inactive'}
                        tone={u.active ? 'green' : 'red'}
                      />
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          store.updateShowroomUser(u.id, { active: !u.active })
                        }
                        className="px-2.5 py-1 rounded-lg border border-blue-100 text-[11px] font-medium hover:bg-[#F4F8FF] cursor-pointer"
                      >
                        {u.active ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Vehicle Form Modal */}
      <Modal
        open={addVehicleOpen}
        onClose={() => setAddVehicleOpen(false)}
        title={editVehicle ? `Edit ${editVehicle.name}` : 'Add Vehicle Model'}
        maxWidth="max-w-lg"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!vName.trim()) return;
            if (editVehicle) {
              store.updateVehicle(editVehicle.id, {
                name: vName.trim(),
                bodyType: vBody,
                fuel: vFuel,
                exShowroomPrice: Math.max(0, vPrice),
                stock: Math.max(0, vStock),
                transmission: vTrans,
                mileageOrRange: vRange,
              });
            } else {
              store.createVehicle({
                name: vName.trim(),
                bodyType: vBody,
                fuel: vFuel,
                exShowroomPrice: Math.max(0, vPrice),
                stock: Math.max(0, vStock),
                imageUrl: '',
                transmission: vTrans,
                mileageOrRange: vRange,
              });
            }
            setAddVehicleOpen(false);
          }}
          className="space-y-3 text-xs"
        >
          <div>
            <label className="block font-semibold text-[#0A2540] mb-1">Model Name *</label>
            <input
              type="text"
              required
              value={vName}
              onChange={(e) => setVName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-blue-100"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">Body Type</label>
              <select
                value={vBody}
                onChange={(e) => setVBody(e.target.value as Vehicle['bodyType'])}
                className="w-full px-3 py-2 rounded-lg border border-blue-100 bg-white"
              >
                <option value="Hatchback">Hatchback</option>
                <option value="Sedan">Sedan</option>
                <option value="SUV">SUV</option>
                <option value="Electric Crossover">Electric Crossover</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">Fuel</label>
              <select
                value={vFuel}
                onChange={(e) => setVFuel(e.target.value as FuelType)}
                className="w-full px-3 py-2 rounded-lg border border-blue-100 bg-white"
              >
                <option value="Petrol">Petrol</option>
                <option value="Diesel">Diesel</option>
                <option value="CNG">CNG</option>
                <option value="Electric">Electric</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">
                Ex-Showroom Price (Rs.)
              </label>
              <input
                type="number"
                min={100000}
                step={10000}
                value={vPrice}
                onChange={(e) => setVPrice(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-blue-100 font-mono-num"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">Stock Units</label>
              <input
                type="number"
                min={0}
                value={vStock}
                onChange={(e) => setVStock(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-blue-100 font-mono-num"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">Transmission</label>
              <input
                type="text"
                value={vTrans}
                onChange={(e) => setVTrans(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-blue-100"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">
                Mileage / Range
              </label>
              <input
                type="text"
                value={vRange}
                onChange={(e) => setVRange(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-blue-100"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-blue-100">
            <button
              type="button"
              onClick={() => setAddVehicleOpen(false)}
              className="px-4 py-2 rounded-lg border border-blue-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#0B5FFF] text-white font-semibold cursor-pointer"
            >
              Save Vehicle
            </button>
          </div>
        </form>
      </Modal>

      {/* Add User Modal */}
      <Modal
        open={addUserOpen}
        onClose={() => setAddUserOpen(false)}
        title="Add Showroom User"
        maxWidth="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!uName.trim() || !uEmail.trim()) return;
            store.createShowroomUser({
              name: uName.trim(),
              role: uRole,
              email: uEmail.trim(),
              phone: uPhone.trim() || '9820100999',
              active: true,
              monthlyTarget: uRole === 'Sales Executive' ? uTarget : 0,
            } as Omit<ShowroomUser, 'id'>);
            setAddUserOpen(false);
          }}
          className="space-y-3 text-xs"
        >
          <div>
            <label className="block font-semibold text-[#0A2540] mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={uName}
              onChange={(e) => setUName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-blue-100"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#0A2540] mb-1">Role</label>
            <select
              value={uRole}
              onChange={(e) => setURole(e.target.value as UserRole)}
              className="w-full px-3 py-2 rounded-lg border border-blue-100 bg-white"
            >
              <option value="Sales Executive">Sales Executive</option>
              <option value="Showroom Manager">Showroom Manager</option>
              <option value="Customer Relations">Customer Relations</option>
              <option value="Admin">Admin</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[#0A2540] mb-1">Email *</label>
            <input
              type="email"
              required
              value={uEmail}
              onChange={(e) => setUEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full px-3 py-2 rounded-lg border border-blue-100"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#0A2540] mb-1">
              Monthly Revenue Target (Rs.)
            </label>
            <input
              type="number"
              min={0}
              step={100000}
              value={uTarget}
              onChange={(e) => setUTarget(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-blue-100 font-mono-num"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-blue-100">
            <button
              type="button"
              onClick={() => setAddUserOpen(false)}
              className="px-4 py-2 rounded-lg border border-blue-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#0B5FFF] text-white font-semibold cursor-pointer"
            >
              Add User
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
