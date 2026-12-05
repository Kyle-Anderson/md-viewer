
# Native Windows folder picker using IFileDialog

$source = @'
using System;
using System.Runtime.InteropServices;

[ComImport]
[Guid("D57C7288-D4AD-4768-BE02-9D969532D960")]
[InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IFileOpenDialog
{
    [PreserveSig] int Show(IntPtr parent);
    [PreserveSig] int SetFileTypes(uint count, IntPtr types);
    [PreserveSig] int SetFileTypeIndex(uint index);
    [PreserveSig] int GetFileTypeIndex(out uint index);
    [PreserveSig] int Advise(IntPtr events, out uint cookie);
    [PreserveSig] int Unadvise(uint cookie);
    [PreserveSig] int SetOptions(uint options);
    [PreserveSig] int GetOptions(out uint options);
    [PreserveSig] int SetDefaultFolder(IntPtr folder);
    [PreserveSig] int SetFolder(IntPtr folder);
    [PreserveSig] int GetFolder(out IntPtr folder);
    [PreserveSig] int GetCurrentSelection(out IntPtr item);
    [PreserveSig] int SetFileName(
        [MarshalAs(UnmanagedType.LPWStr)] string name);
    [PreserveSig] int GetFileName(out IntPtr name);
    [PreserveSig] int SetTitle(
        [MarshalAs(UnmanagedType.LPWStr)] string title);
    [PreserveSig] int SetOkButtonLabel(
        [MarshalAs(UnmanagedType.LPWStr)] string label);
    [PreserveSig] int SetFileNameLabel(
        [MarshalAs(UnmanagedType.LPWStr)] string label);
    [PreserveSig] int GetResult(out IShellItem item);
    [PreserveSig] int AddPlace(IntPtr item, uint alignment);
    [PreserveSig] int SetDefaultExtension(
        [MarshalAs(UnmanagedType.LPWStr)] string extension);
    [PreserveSig] int Close(int result);
    [PreserveSig] int SetClientGuid(ref Guid guid);
    [PreserveSig] int ClearClientData();
    [PreserveSig] int SetFilter(IntPtr filter);
    [PreserveSig] int GetResults(out IntPtr results);
    [PreserveSig] int GetSelectedItems(out IntPtr items);
}

[ComImport]
[Guid("43826D1E-E718-42EE-BC55-A1E261C37BFE")]
[InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IShellItem
{
    [PreserveSig] int BindToHandler(
        IntPtr bindContext, ref Guid handler, ref Guid iid,
        out IntPtr result);

    [PreserveSig] int GetParent(out IntPtr parent);

    [PreserveSig] int GetDisplayName(
        uint nameType, out IntPtr name);

    [PreserveSig] int GetAttributes(
        uint mask, out uint attributes);

    [PreserveSig] int Compare(
        IShellItem item, uint hint, out int order);
}

public static class NativeFolderPicker
{
    private const int Cancelled = unchecked((int)0x800704C7);

    private const uint ForceFileSystem = 0x40;
    private const uint PickFolders = 0x20;
    private const uint PathMustExist = 0x800;
    private const uint NoChangeDirectory = 0x8;

    private const uint FileSystemPath = 0x80058000;

    private static void Check(int result)
    {
        if (result < 0)
            Marshal.ThrowExceptionForHR(result);
    }

    public static string SelectFolder()
    {
        Type dialogType = Type.GetTypeFromCLSID(
            new Guid("DC1C5A9C-E88A-4DDE-A5A1-60F82A20AEF7"),
            true
        );

        object instance = Activator.CreateInstance(dialogType);
        IShellItem selectedItem = null;

        try
        {
            IFileOpenDialog dialog = (IFileOpenDialog)instance;

            uint options;
            Check(dialog.GetOptions(out options));

            options |= ForceFileSystem
                     | PickFolders
                     | PathMustExist
                     | NoChangeDirectory;

            Check(dialog.SetOptions(options));

            Check(dialog.SetTitle("Select a workspace folder"));
            Check(dialog.SetOkButtonLabel("Select Folder"));

            int result = dialog.Show(IntPtr.Zero);

            if (result == Cancelled)
                return null;

            Check(result);

            Check(dialog.GetResult(out selectedItem));

            IntPtr pathPointer = IntPtr.Zero;

            try
            {
                Check(selectedItem.GetDisplayName(
                    FileSystemPath,
                    out pathPointer
                ));

                return Marshal.PtrToStringUni(pathPointer);
            }
            finally
            {
                if (pathPointer != IntPtr.Zero)
                    Marshal.FreeCoTaskMem(pathPointer);
            }
        }
        finally
        {
            if (selectedItem != null)
                Marshal.ReleaseComObject(selectedItem);

            if (instance != null)
                Marshal.ReleaseComObject(instance);
        }
    }
}
'@

try {
    Add-Type -TypeDefinition $source -Language CSharp

    $selectedPath = [NativeFolderPicker]::SelectFolder()

    if ($null -ne $selectedPath) {
        [Console]::Write($selectedPath)
    }
    else {
        [Console]::Write("__DIRECTORY_SELECTION_CANCELLED__")
    }
}
catch {
    [Console]::Error.WriteLine($_.Exception.Message)
    exit 1
}
