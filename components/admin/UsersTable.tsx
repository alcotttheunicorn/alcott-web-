import React from 'react'
import { type AdminUser } from '@/lib/api/admin-api'
import { AdminUsersTableSkeleton } from '@/components/shared/skeletons'

interface UsersTableProps {
    loading: boolean;
    error: string;
    visibleUsers: AdminUser[];
    selectedUser: AdminUser | null;
    setSelectedUser: (user: AdminUser) => void;
    getDisplayName: (user: AdminUser) => string;
    currentPage: number;
    setCurrentPage: (page: number | ((p: number) => number)) => void;
    totalPages: number;
}

export function UsersTable({
    loading,
    error,
    visibleUsers,
    selectedUser,
    setSelectedUser,
    getDisplayName,
    currentPage,
    setCurrentPage,
    totalPages,
}: UsersTableProps) {
    return (
        <div className="mt-6 bg-white border border-[#E6E8EE] rounded-xl p-4">
            <h3 className="text-lg font-bold text-[#14202E] text-center mb-4">Users List</h3>

            {loading ? (
                <AdminUsersTableSkeleton />
            ) : error ? (
                <p className="text-center text-[#5B6675] py-8">{error}</p>
            ) : (
                <>
                    <table className="w-full">
                        <thead>
                            <tr className="border-b border-[#E6E8EE]">
                                <th className="text-left text-sm font-bold text-[#14202E] pb-3 pl-4">Name</th>
                                <th className="text-center text-sm font-bold text-[#14202E] pb-3">Email</th>
                                <th className="text-right text-sm font-bold text-[#14202E] pb-3 pr-4">Tel. No</th>
                            </tr>
                        </thead>
                        <tbody>
                            {visibleUsers.length === 0 ? (
                                <tr>
                                    <td colSpan={3} className="text-center text-[#5B6675] py-8">No users found.</td>
                                </tr>
                            ) : visibleUsers.map((user) => (
                                <tr
                                    key={user.id}
                                    onClick={() => setSelectedUser(user)}
                                    className={`border-b border-[#EEF0F4] cursor-pointer hover:bg-[#F7F8FB] ${selectedUser?.id === user.id ? 'bg-[#E8E9FF]/40' : ''}`}
                                >
                                    <td className="text-left text-sm text-[#3A4654] py-3 pl-4">{getDisplayName(user)}</td>
                                    <td className="text-center text-sm text-[#3A4654] py-3">{user.email}</td>
                                    <td className="text-right text-sm text-[#3A4654] py-3 pr-4">{user.phone_number ?? '—'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    <div className="flex items-center justify-end gap-2 mt-4">
                        <button
                            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                            disabled={currentPage === 1}
                            className="text-[#4043FF] text-sm font-semibold hover:underline disabled:opacity-40 disabled:no-underline disabled:cursor-not-allowed cursor-pointer"
                        >
                            &lt; Previous
                        </button>
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                            <button
                                key={page}
                                onClick={() => setCurrentPage(page)}
                                className={`w-6 h-6 rounded text-sm font-semibold cursor-pointer ${currentPage === page ? 'bg-[#4043FF] text-white' : 'text-[#5B6675] hover:bg-[#F1F3F7]'}`}
                            >
                                {page}
                            </button>
                        ))}
                        <button
                            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                            disabled={currentPage === totalPages}
                            className="text-[#4043FF] text-sm font-semibold hover:underline disabled:opacity-40 disabled:no-underline disabled:cursor-not-allowed cursor-pointer"
                        >
                            Next &gt;
                        </button>
                    </div>
                </>
            )}
        </div>
    )
}
