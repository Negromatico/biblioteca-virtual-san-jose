// Admin Setup Script for Biblioteca SAN JOSE
// This script creates the default bibliotecario account

import { auth, db } from '../firebase-config.js';
import { 
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import { 
    doc, 
    setDoc, 
    getDoc,
    serverTimestamp 
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

// Default admin credentials
const ADMIN_CREDENTIALS = {
    email: 'estebanber24@gmail.com',
    password: 'admin123',
    name: 'Esteban Bibliotecario',
    role: 'bibliotecario'
};

// Function to create admin user
export async function createAdminUser() {
    console.log('🔧 Verificando usuario administrador...');
    
    try {
        // Check if admin user already exists by trying to sign in
        try {
            await signInWithEmailAndPassword(auth, ADMIN_CREDENTIALS.email, ADMIN_CREDENTIALS.password);
            console.log('✅ Usuario administrador ya existe y funciona correctamente');
            await signOut(auth); // Sign out immediately
            return { success: true, message: 'Usuario administrador ya existe' };
        } catch (signInError) {
            if (signInError.code === 'auth/user-not-found' || signInError.code === 'auth/wrong-password') {
                console.log('👤 Creando usuario administrador...');
                
                // Create the admin user
                const userCredential = await createUserWithEmailAndPassword(
                    auth, 
                    ADMIN_CREDENTIALS.email, 
                    ADMIN_CREDENTIALS.password
                );
                
                const user = userCredential.user;
                console.log('✅ Usuario creado con UID:', user.uid);
                
                // Save admin profile to Firestore
                await setDoc(doc(db, 'users', user.uid), {
                    name: ADMIN_CREDENTIALS.name,
                    email: ADMIN_CREDENTIALS.email,
                    role: ADMIN_CREDENTIALS.role,
                    createdAt: serverTimestamp(),
                    isActive: true,
                    isAdmin: true,
                    permissions: [
                        'read_books',
                        'reserve_books', 
                        'view_own_loans',
                        'manage_loans',
                        'view_reports',
                        'manage_books',
                        'manage_users'
                    ]
                });
                
                console.log('✅ Perfil de administrador guardado en Firestore');
                
                // Sign out the admin user
                await signOut(auth);
                
                return { 
                    success: true, 
                    message: 'Usuario administrador creado exitosamente',
                    credentials: {
                        email: ADMIN_CREDENTIALS.email,
                        password: ADMIN_CREDENTIALS.password,
                        role: ADMIN_CREDENTIALS.role
                    }
                };
            } else {
                throw signInError;
            }
        }
    } catch (error) {
        console.error('❌ Error creando usuario administrador:', error);
        
        let errorMessage = 'Error desconocido';
        switch (error.code) {
            case 'auth/email-already-in-use':
                errorMessage = 'El email ya está en uso pero con credenciales diferentes';
                break;
            case 'auth/weak-password':
                errorMessage = 'La contraseña es muy débil';
                break;
            case 'auth/invalid-email':
                errorMessage = 'Email inválido';
                break;
            default:
                errorMessage = error.message;
        }
        
        return { 
            success: false, 
            message: errorMessage,
            error: error.code 
        };
    }
}

// Function to verify admin user exists
export async function verifyAdminUser() {
    try {
        const result = await signInWithEmailAndPassword(auth, ADMIN_CREDENTIALS.email, ADMIN_CREDENTIALS.password);
        await signOut(auth);
        return true;
    } catch (error) {
        return false;
    }
}

// Auto-setup function that runs on page load
export async function autoSetupAdmin() {
    console.log('🚀 Iniciando configuración automática del administrador...');
    
    // Wait a bit for Firebase to initialize
    setTimeout(async () => {
        try {
            const result = await createAdminUser();
            
            if (result.success) {
                // Show success message to user
                if (window.showToast) {
                    window.showToast(`✅ ${result.message}`, 'success');
                }
                
                // Display credentials in console for easy access
                if (result.credentials) {
                    console.log('🔑 CREDENCIALES DE ADMINISTRADOR:');
                    console.log('📧 Email:', result.credentials.email);
                    console.log('🔒 Contraseña:', result.credentials.password);
                    console.log('👤 Rol:', result.credentials.role);
                    console.log('');
                    console.log('💡 Usa estas credenciales para acceder como bibliotecario');
                }
            } else {
                console.warn('⚠️ No se pudo crear el usuario administrador:', result.message);
                if (window.showToast) {
                    window.showToast(`⚠️ Si no puedes iniciar sesión, ve a: /create-admin.html`, 'warning');
                }
            }
        } catch (error) {
            console.error('❌ Error en configuración automática:', error);
            console.log('💡 Si hay problemas, ve a: http://127.0.0.1:3000/create-admin.html');
        }
    }, 3000); // Wait 3 seconds for Firebase to be ready
}

// Export for use in main app
export default {
    createAdminUser,
    verifyAdminUser,
    autoSetupAdmin,
    ADMIN_CREDENTIALS
};
